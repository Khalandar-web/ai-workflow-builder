import type { Request, Response } from 'express';
import { adminQuery } from './_utils/graphql';
import { executeSteps } from './_utils/execution';

export default async function handler(req: Request, res: Response) {
  try {
    const { input: hasuraInput } = req.body;
    const { workflow_id, payload } = hasuraInput;

    // 1. Get workflow and validate it has a webhook trigger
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
          triggers(where: { trigger_type: { _eq: "webhook" }, is_active: { _eq: true } }) {
            id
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

    if (workflow.triggers.length === 0) {
      return res.status(400).json({ message: 'Workflow does not have an active webhook trigger' });
    }

    // 2. Check quota
    if (workflow.organization.quota_used >= workflow.organization.quota_limit) {
      return res.status(402).json({ message: 'Organization quota exhausted' });
    }

    // 3. Optional: validate webhook secret from trigger config
    const triggerConfig = workflow.triggers[0].config || {};
    if (triggerConfig.secret) {
      const providedSecret = payload?.webhook_secret || req.headers['x-webhook-secret'];
      if (providedSecret !== triggerConfig.secret) {
        return res.status(401).json({ message: 'Invalid webhook secret' });
      }
    }

    if (workflow.steps.length === 0) {
      return res.status(400).json({ message: 'Workflow has no steps to execute' });
    }

    // 4. Create workflow run
    const stepRunsInput = workflow.steps.map((step: any) => ({
      workflow_step_id: step.id,
      step_order: step.step_order,
      status: 'pending',
    }));

    const createRunQuery = `
      mutation CreateWebhookRun(
        $workflow_id: uuid!,
        $org_id: uuid!,
        $input: jsonb,
        $step_runs: [step_runs_insert_input!]!
      ) {
        insert_workflow_runs_one(object: {
          workflow_id: $workflow_id,
          org_id: $org_id,
          status: "running",
          trigger_type: "webhook",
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
      input: payload || {},
      step_runs: stepRunsInput,
    });
    const workflowRun = runData.insert_workflow_runs_one;

    console.log(`[webhookTrigger] Created run ${workflowRun.id} via webhook for workflow ${workflow_id}`);

    // 5. Build executable steps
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
      message: 'Webhook-triggered workflow execution started',
    });

    executeSteps(workflowRun.id, executableSteps, payload || {}, workflow.org_id).catch(err => {
      console.error(`[webhookTrigger] Execution error for run ${workflowRun.id}:`, err);
    });

  } catch (error: any) {
    console.error('[webhookTrigger] Error:', error);
    return res.status(500).json({ message: error.message || 'Internal Server Error' });
  }
}
