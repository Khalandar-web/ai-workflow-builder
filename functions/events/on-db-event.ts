import type { Request, Response } from 'express';
import { adminQuery } from '../_utils/graphql';
import { executeSteps } from '../_utils/execution';

export default async function handler(req: Request, res: Response) {
  try {
    const { event } = req.body;
    
    if (!event || !event.data || !event.data.new) {
      return res.status(400).json({ message: 'Invalid event payload' });
    }

    const watchedRecord = event.data.new;
    const orgId = watchedRecord.org_id;

    if (!orgId) {
      return res.status(400).json({ message: 'No org_id in watched record' });
    }

    // 1. Find workflows with db_event trigger in this org
    const getWorkflowsQuery = `
      query GetWorkflows($orgId: uuid!) {
        workflow_triggers(where: { workflow: { org_id: { _eq: $orgId } }, trigger_type: { _eq: "db_event" }, is_active: { _eq: true } }) {
          workflow {
            id
            steps(order_by: { step_order: asc }) {
              id
              step_type
              config
            }
            organization {
              quota_used
              quota_limit
            }
          }
        }
      }
    `;
    const wfData = await adminQuery(getWorkflowsQuery, { orgId });
    const triggers = wfData.workflow_triggers;

    if (triggers.length === 0) {
      return res.status(200).json({ message: 'No matching workflows found' });
    }

    // Process each matching workflow
    for (const trigger of triggers) {
      const workflow = trigger.workflow;
      
      if (workflow.organization.quota_used >= workflow.organization.quota_limit) {
        console.log(`Quota exceeded for org ${orgId}, skipping workflow ${workflow.id}`);
        continue;
      }

      // Create Workflow Run and Step Runs
      const createRunQuery = `
        mutation CreateRun($workflowId: uuid!, $steps: [step_runs_insert_input!]!) {
          insert_workflow_runs_one(object: {
            workflow_id: $workflowId,
            status: "running",
            trigger_type: "db_event",
            step_runs: {
              data: $steps
            }
          }) {
            id
            step_runs(order_by: { step_order: asc }) {
              id
              step_id
              step_order
            }
          }
        }
      `;

      const stepRunsData = workflow.steps.map((step: any, index: number) => ({
        step_id: step.id,
        step_order: index + 1,
        status: 'pending'
      }));

      const runData = await adminQuery(createRunQuery, { workflowId: workflow.id, steps: stepRunsData });
      const workflowRun = runData.insert_workflow_runs_one;

      const executableSteps = workflowRun.step_runs.map((sr: any) => {
        const originalStep = workflow.steps.find((s: any) => s.id === sr.step_id);
        return {
          id: sr.id,
          step_type: originalStep.step_type,
          config: originalStep.config
        };
      });

      // Execute steps asynchronously
      executeSteps(workflowRun.id, executableSteps, watchedRecord, trigger.workflow.org_id).catch(err => {
        console.error(`[onDbEvent] Execution error for run ${workflowRun.id}:`, err);
      });
    }

    return res.status(200).json({ message: `Triggered ${triggers.length} workflows` });
  } catch (error: any) {
    console.error('on-db-event error:', error);
    return res.status(500).json({ message: error.message || 'Internal Server Error' });
  }
}
