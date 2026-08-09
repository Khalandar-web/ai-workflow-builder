import type { Request, Response } from 'express';
import { adminQuery } from '../_utils/graphql';
import { executeSteps } from '../_utils/execution';

export default async function handler(req: Request, res: Response) {
  try {
    // 1. Get all active scheduled triggers
    const getTriggersQuery = `
      query GetScheduledTriggers {
        workflow_triggers(where: { trigger_type: { _eq: "scheduled" }, is_active: { _eq: true } }) {
          id
          config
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
    const data = await adminQuery(getTriggersQuery);
    const triggers = data.workflow_triggers;

    let triggeredCount = 0;

    for (const trigger of triggers) {
      const workflow = trigger.workflow;
      
      // In a real app, evaluate the cron expression `trigger.config.cron_expression` against current time.
      // For this implementation, we run them if they exist as requested.

      if (workflow.organization.quota_used >= workflow.organization.quota_limit) {
        continue;
      }

      const createRunQuery = `
        mutation CreateRun($workflowId: uuid!, $steps: [step_runs_insert_input!]!) {
          insert_workflow_runs_one(object: {
            workflow_id: $workflowId,
            status: "running",
            trigger_type: "scheduled",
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
      executeSteps(workflowRun.id, executableSteps, { scheduled_at: new Date().toISOString() }, trigger.workflow.org_id).catch(err => {
        console.error(`[scheduledTrigger] Execution error for run ${workflowRun.id}:`, err);
      });

      triggeredCount++;

      // Update last_run_at
      const newConfig = { ...trigger.config, last_run_at: new Date().toISOString() };
      const updateTriggerQuery = `
        mutation UpdateTrigger($id: uuid!, $config: jsonb!) {
          update_workflow_triggers_by_pk(pk_columns: {id: $id}, _set: {config: $config}) {
            id
          }
        }
      `;
      await adminQuery(updateTriggerQuery, { id: trigger.id, config: newConfig });
    }

    return res.status(200).json({ message: `Triggered ${triggeredCount} scheduled workflows` });
  } catch (error: any) {
    console.error('scheduled-trigger error:', error);
    return res.status(500).json({ message: error.message || 'Internal Server Error' });
  }
}
