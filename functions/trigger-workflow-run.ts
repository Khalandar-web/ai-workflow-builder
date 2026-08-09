import type { Request, Response } from 'express';
import { adminQuery } from './_utils/graphql';
import { getUserOrgRole } from './_utils/permissions';
import { executeSteps } from './_utils/execution';

export default async function handler(req: Request, res: Response) {
  try {
    const { input: hasuraInput, session_variables } = req.body;

    const { workflow_id, input } = hasuraInput;
    const userId = session_variables?.['x-hasura-user-id'];

    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized: No user session' });
    }

    // 1. Get Workflow with org, steps, and quota info
    const getWorkflowQuery = `
      query GetWorkflow($id: uuid!) {
        workflows_by_pk(id: $id) {
          id
          org_id
          is_active
          steps(order_by: { step_order: asc }) {
            id
            step_order
            name
            step_type
            config
          }
          organization {
            id
            quota_used
            quota_limit
          }
        }
      }
    `;
    const wfData = await adminQuery(getWorkflowQuery, { id: workflow_id });
    const workflow = wfData.workflows_by_pk;

    if (!workflow) {
      return res.status(404).json({ message: 'Workflow not found' });
    }

    if (!workflow.is_active) {
      return res.status(400).json({ message: 'Workflow is not active' });
    }

    // 2. Permission check — Layer 2: verify owner or editor in org
    const role = await getUserOrgRole(userId, workflow.org_id);
    if (role !== 'owner' && role !== 'editor') {
      return res.status(403).json({ message: 'Forbidden: Only owners and editors can trigger workflow runs' });
    }

    // 3. Quota check
    if (workflow.organization.quota_used >= workflow.organization.quota_limit) {
      return res.status(402).json({ message: 'Organization quota exhausted. Contact your org owner.' });
    }

    if (workflow.steps.length === 0) {
      return res.status(400).json({ message: 'Workflow has no steps to execute' });
    }

    // 4. Create workflow_run with step_runs
    const stepRunsInput = workflow.steps.map((step: any) => ({
      workflow_step_id: step.id,
      step_order: step.step_order,
      status: 'pending',
    }));

    const createRunQuery = `
      mutation CreateWorkflowRun(
        $workflow_id: uuid!,
        $org_id: uuid!,
        $triggered_by: uuid!,
        $input: jsonb,
        $step_runs: [step_runs_insert_input!]!
      ) {
        insert_workflow_runs_one(object: {
          workflow_id: $workflow_id,
          org_id: $org_id,
          status: "running",
          trigger_type: "manual",
          triggered_by: $triggered_by,
          input: $input,
          started_at: "now()",
          step_runs: {
            data: $step_runs
          }
        }) {
          id
          step_runs(order_by: { step_order: asc }) {
            id
            workflow_step_id
            step_order
          }
        }
      }
    `;

    const runData = await adminQuery(createRunQuery, {
      workflow_id,
      org_id: workflow.org_id,
      triggered_by: userId,
      input: input || {},
      step_runs: stepRunsInput,
    });
    const workflowRun = runData.insert_workflow_runs_one;

    console.log(`[triggerWorkflowRun] Created run ${workflowRun.id} for workflow ${workflow_id}`);

    // 5. Build executable steps (map step_runs to step configs)
    const executableSteps = workflowRun.step_runs.map((sr: any) => {
      const originalStep = workflow.steps.find((s: any) => s.id === sr.workflow_step_id);
      return {
        id: sr.id,
        step_type: originalStep!.step_type,
        config: originalStep!.config,
      };
    });

    // 6. Return immediately, execute in background
    res.status(200).json({
      workflow_run_id: workflowRun.id,
      status: 'running',
      message: 'Workflow execution started',
    });

    // 7. Execute steps in background
    executeSteps(workflowRun.id, executableSteps, input || {}, workflow.org_id).catch(err => {
      console.error(`[triggerWorkflowRun] Execution error for run ${workflowRun.id}:`, err);
    });

  } catch (error: any) {
    console.error('[triggerWorkflowRun] Error:', error);
    return res.status(500).json({ message: error.message || 'Internal Server Error' });
  }
}
