import { gql } from '@apollo/client';

export const GET_ORG_WORKFLOWS = gql`
  query GetOrgWorkflows($orgId: uuid!) {
    workflows(where: { org_id: { _eq: $orgId } }, order_by: { updated_at: desc }) {
      id
      name
      description
      is_active
      created_at
      updated_at
      steps(order_by: { step_order: asc }) {
        id
        step_order
        name
        step_type
        config
      }
      triggers {
        id
        trigger_type
        config
        is_active
      }
      runs(limit: 1, order_by: { created_at: desc }) {
        id
        status
        trigger_type
        created_at
        started_at
        completed_at
      }
    }
  }
`;

export const GET_WORKFLOW = gql`
  query GetWorkflow($id: uuid!) {
    workflows_by_pk(id: $id) {
      id
      name
      description
      is_active
      org_id
      created_by
      steps(order_by: { step_order: asc }) {
        id
        step_order
        name
        step_type
        config
      }
      triggers {
        id
        trigger_type
        config
        is_active
      }
      runs(order_by: { created_at: desc }, limit: 10) {
        id
        status
        trigger_type
        created_at
        started_at
        completed_at
      }
    }
  }
`;

export const GET_MY_ORGS = gql`
  query GetMyOrgs {
    org_members {
      id
      role
      organization {
        id
        name
        quota_limit
        quota_used
      }
    }
  }
`;

export const GET_ORG_USAGE_STATS = gql`
  query GetOrgUsageStats($orgId: uuid!) {
    org_usage_stats(where: { org_id: { _eq: $orgId } }) {
      org_id
      org_name
      quota_limit
      quota_used
      runs_this_month
      avg_run_duration_seconds
    }
  }
`;

export const GET_WORKFLOW_RUNS = gql`
  query GetWorkflowRuns($workflowId: uuid!) {
    workflow_runs(where: { workflow_id: { _eq: $workflowId } }, order_by: { created_at: desc }) {
      id
      status
      trigger_type
      triggered_by
      started_at
      completed_at
      created_at
      step_runs(order_by: { step_order: asc }) {
        id
        status
        step_order
        output
        error
        attempt_count
        approved_by
        approved_at
        workflow_step {
          name
          step_type
        }
      }
    }
  }
`;

export const GET_ORG_MEMBERS = gql`
  query GetOrgMembers($orgId: uuid!) {
    org_members(where: { org_id: { _eq: $orgId } }) {
      id
      user_id
      role
      created_at
      user {
        id
        displayName
        email
      }
    }
  }
`;
