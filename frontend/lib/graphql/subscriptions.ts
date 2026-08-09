import { gql } from '@apollo/client';

export const STEP_RUN_PROGRESS = gql`
  subscription StepRunProgress($workflowRunId: uuid!) {
    step_runs(where: { workflow_run_id: { _eq: $workflowRunId } }, order_by: { step_order: asc }) {
      id
      status
      step_order
      input
      output
      error
      attempt_count
      approved_by
      approved_at
      started_at
      completed_at
      workflow_step {
        name
        step_type
        config
      }
    }
  }
`;

export const WORKFLOW_RUN_STATUS = gql`
  subscription WorkflowRunStatus($workflowRunId: uuid!) {
    workflow_runs_by_pk(id: $workflowRunId) {
      id
      status
      started_at
      completed_at
    }
  }
`;
