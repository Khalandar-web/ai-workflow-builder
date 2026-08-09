import type { Request, Response } from 'express';
import { adminQuery } from './_utils/graphql';
import { getUserOrgRole } from './_utils/permissions';
import { executeSteps } from './_utils/execution';

export default async function handler(req: Request, res: Response) {
  try {
    const { input: hasuraInput, session_variables } = req.body;

    const { step_run_id } = hasuraInput;
    const userId = session_variables?.['x-hasura-user-id'];

    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized: No user session' });
    }

    // 1. Get the step run with full context
    const getStepQuery = `
      query GetStepRun($id: uuid!) {
        step_runs_by_pk(id: $id) {
          id
          status
          step_order
          output
          workflow_run {
            id
            workflow_id
            workflow {
              org_id
              steps(order_by: { step_order: asc }) {
                id
                step_order
                name
                step_type
                config
              }
            }
            step_runs(order_by: { step_order: asc }) {
              id
              workflow_step_id
              step_order
              status
            }
          }
        }
      }
    `;
    const stepData = await adminQuery(getStepQuery, { id: step_run_id });
    const stepRun = stepData.step_runs_by_pk;

    if (!stepRun) {
      return res.status(404).json({ message: 'Step run not found' });
    }

    if (stepRun.status !== 'paused') {
      return res.status(400).json({ message: `Step is not paused (current status: ${stepRun.status})` });
    }

    const workflowRun = stepRun.workflow_run;
    const workflowRunId = workflowRun.id;
    const orgId = workflowRun.workflow.org_id;
    const allWorkflowSteps = workflowRun.workflow.steps;
    const allStepRuns = workflowRun.step_runs;

    // 2. Layer 2 Permission Check — approver must be owner or editor
    const role = await getUserOrgRole(userId, orgId);
    if (role !== 'owner' && role !== 'editor') {
      return res.status(403).json({
        message: 'Forbidden: Only owners and editors can approve steps',
      });
    }

    // 3. Mark step as approved and completed
    const approveQuery = `
      mutation ApproveStep(
        $stepRunId: uuid!,
        $userId: uuid!,
        $approvedAt: timestamptz!,
        $workflowRunId: uuid!
      ) {
        update_step_runs_by_pk(
          pk_columns: { id: $stepRunId },
          _set: {
            status: "completed",
            approved_by: $userId,
            approved_at: $approvedAt,
            completed_at: $approvedAt
          }
        ) {
          id
        }
        update_workflow_runs_by_pk(
          pk_columns: { id: $workflowRunId },
          _set: { status: "running" }
        ) {
          id
        }
      }
    `;
    const now = new Date().toISOString();
    await adminQuery(approveQuery, {
      stepRunId: step_run_id,
      userId,
      approvedAt: now,
      workflowRunId,
    });

    console.log(`[approveStep] Step ${step_run_id} approved by ${userId} in run ${workflowRunId}`);

    // 4. Find remaining steps that haven't been executed yet
    const currentStepOrder = stepRun.step_order;
    const remainingStepRuns = allStepRuns.filter(
      (sr: any) => sr.step_order > currentStepOrder && sr.status === 'pending'
    );

    if (remainingStepRuns.length === 0) {
      // No more steps — mark run as completed
      const completeQuery = `
        mutation CompleteRun($id: uuid!, $completedAt: timestamptz!) {
          update_workflow_runs_by_pk(
            pk_columns: { id: $id },
            _set: { status: "completed", completed_at: $completedAt }
          ) { id }
        }
      `;
      await adminQuery(completeQuery, { id: workflowRunId, completedAt: now });

      return res.status(200).json({
        success: true,
        message: 'Step approved. Workflow completed — no remaining steps.',
        workflow_run_id: workflowRunId,
      });
    }

    // 5. Build executable steps for remaining
    const executableSteps = remainingStepRuns.map((sr: any) => {
      const originalStep = allWorkflowSteps.find((s: any) => s.id === sr.workflow_step_id);
      return {
        id: sr.id,
        step_type: originalStep!.step_type,
        config: originalStep!.config,
      };
    });

    // 6. Return immediately, resume execution in background
    res.status(200).json({
      success: true,
      message: 'Step approved. Workflow resuming.',
      workflow_run_id: workflowRunId,
    });

    // Pass the output of the approved step as input to the next steps
    executeSteps(workflowRunId, executableSteps, stepRun.output || {}, orgId).catch(err => {
      console.error(`[approveStep] Resume execution error for run ${workflowRunId}:`, err);
    });

  } catch (error: any) {
    console.error('[approveStep] Error:', error);
    return res.status(500).json({ message: error.message || 'Internal Server Error' });
  }
}
