import { adminQuery } from './graphql';
import { executeLlmCall } from './steps/llm-call';
import { executeHttpRequest } from './steps/http-request';
import { executeDbWrite } from './steps/db-write';
import { executeNotify } from './steps/notify';
import { executeConditionalBranch } from './steps/conditional-branch';
import { executeApprovalGate } from './steps/approval-gate';

interface StepDef {
  id: string;          // step_run_id
  step_type: string;
  config: any;
}

export async function executeSteps(
  workflowRunId: string,
  steps: StepDef[],
  initialInput: any,
  orgId?: string
): Promise<{ status: string; message: string }> {
  let currentInput = initialInput;
  let skipCounter = 0;

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];

    // Handle skipped steps from conditional branches
    if (skipCounter > 0) {
      await updateStepRunStatus(step.id, 'skipped', {});
      skipCounter--;
      continue;
    }

    // Mark step as running
    await updateStepRunStatus(step.id, 'running', {
      started_at: new Date().toISOString(),
      attempt_count_inc: 1,
    });

    let result: any = {};
    let lastError: string | null = null;
    const maxAttempts = (step.step_type === 'llm_call' || step.step_type === 'http_request') ? 2 : 1;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const stepConfig = step.config || {};

        switch (step.step_type) {
          case 'llm_call':
            result = await executeLlmCall(stepConfig, currentInput);
            break;
          case 'http_request':
            result = await executeHttpRequest(stepConfig, currentInput);
            break;
          case 'db_write':
            result = await executeDbWrite(stepConfig, currentInput);
            break;
          case 'notify':
            result = await executeNotify(stepConfig, currentInput, orgId);
            break;
          case 'conditional_branch':
            result = await executeConditionalBranch(stepConfig, currentInput);
            break;
          case 'approval_gate':
            result = await executeApprovalGate(stepConfig, currentInput);
            break;
          default:
            result = { error: `Unknown step type: ${step.step_type}` };
        }

        if (!result.error) {
          lastError = null;
          break; // Success, exit retry loop
        }
        lastError = result.error;
      } catch (e: any) {
        lastError = e.message || 'Unexpected execution error';
        result = { error: lastError };
      }

      // Retry delay
      if (attempt < maxAttempts - 1) {
        console.log(`Step ${step.id} attempt ${attempt + 1} failed, retrying in 2s...`);
        await updateStepRunStatus(step.id, 'running', { attempt_count_inc: 1 });
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }

    // Handle failure after all retries
    if (lastError) {
      await updateStepRunStatus(step.id, 'failed', {
        error: lastError,
        completed_at: new Date().toISOString(),
      });
      await updateWorkflowRunStatus(workflowRunId, 'failed', {});
      return { status: 'failed', message: lastError };
    }

    // Handle approval gate pause
    if (result.pause) {
      await updateStepRunStatus(step.id, 'paused', {
        output: result.output || { message: result.message },
      });
      await updateWorkflowRunStatus(workflowRunId, 'paused', {});
      return { status: 'paused', message: result.message || 'Awaiting approval' };
    }

    // Handle conditional branch skip
    if (result.skip_count !== undefined && result.skip_count > 0) {
      skipCounter = result.skip_count;
    }

    // Mark step as completed
    currentInput = result.output;
    await updateStepRunStatus(step.id, 'completed', {
      output: result.output,
      completed_at: new Date().toISOString(),
    });
  }

  // All steps completed
  await updateWorkflowRunStatus(workflowRunId, 'completed', {
    completed_at: new Date().toISOString(),
  });
  return { status: 'completed', message: 'Workflow completed successfully' };
}

async function updateStepRunStatus(
  stepRunId: string,
  status: string,
  updates: {
    started_at?: string;
    completed_at?: string;
    output?: any;
    error?: string;
    attempt_count_inc?: number;
  }
) {
  const setObj: any = { status };
  if (updates.started_at !== undefined) setObj.started_at = updates.started_at;
  if (updates.completed_at !== undefined) setObj.completed_at = updates.completed_at;
  if (updates.output !== undefined) setObj.output = updates.output;
  if (updates.error !== undefined) setObj.error = updates.error;

  const query = `
    mutation UpdateStepRun(
      $id: uuid!,
      $setObj: step_runs_set_input,
      $attempt_inc: Int
    ) {
      update_step_runs_by_pk(
        pk_columns: { id: $id },
        _set: $setObj,
        _inc: { attempt_count: $attempt_inc }
      ) {
        id
      }
    }
  `;
  await adminQuery(query, {
    id: stepRunId,
    setObj,
    attempt_inc: updates.attempt_count_inc || 0,
  });
}

export async function updateWorkflowRunStatus(
  runId: string,
  status: string,
  updates: { completed_at?: string }
) {
  const query = `
    mutation UpdateWorkflowRun(
      $id: uuid!,
      $status: String!,
      $completed_at: timestamptz
    ) {
      update_workflow_runs_by_pk(
        pk_columns: { id: $id },
        _set: {
          status: $status,
          completed_at: $completed_at
        }
      ) {
        id
        workflow {
          org_id
        }
      }
    }
  `;
  const res = await adminQuery(query, {
    id: runId,
    status,
    completed_at: updates.completed_at || null,
  });

  // Increment org quota on completion
  if (status === 'completed' && res.update_workflow_runs_by_pk) {
    const orgId = res.update_workflow_runs_by_pk.workflow.org_id;
    const incrementQuery = `
      mutation IncrementOrgQuota($orgId: uuid!) {
        update_organizations_by_pk(
          pk_columns: { id: $orgId },
          _inc: { quota_used: 1 }
        ) {
          id
          quota_used
        }
      }
    `;
    await adminQuery(incrementQuery, { orgId });
  }
}
