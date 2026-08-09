import { gql } from '@apollo/client';

export const CREATE_WORKFLOW = gql`
  mutation CreateWorkflow($org_id: uuid!, $name: String!, $description: String) {
    insert_workflows_one(object: { org_id: $org_id, name: $name, description: $description }) {
      id
      name
    }
  }
`;

export const UPDATE_WORKFLOW = gql`
  mutation UpdateWorkflow($id: uuid!, $name: String!, $description: String, $is_active: Boolean) {
    update_workflows_by_pk(pk_columns: { id: $id }, _set: { name: $name, description: $description, is_active: $is_active }) {
      id
      name
    }
  }
`;

export const DELETE_WORKFLOW = gql`
  mutation DeleteWorkflow($id: uuid!) {
    delete_workflows_by_pk(id: $id) {
      id
    }
  }
`;

export const UPSERT_WORKFLOW_STEPS = gql`
  mutation UpsertWorkflowSteps($objects: [workflow_steps_insert_input!]!) {
    insert_workflow_steps(objects: $objects, on_conflict: { constraint: workflow_steps_workflow_id_step_order_key, update_columns: [name, step_type, config] }) {
      affected_rows
      returning {
        id
        step_order
        name
        step_type
      }
    }
  }
`;

export const DELETE_WORKFLOW_STEP = gql`
  mutation DeleteWorkflowStep($id: uuid!) {
    delete_workflow_steps_by_pk(id: $id) {
      id
    }
  }
`;

export const UPSERT_WORKFLOW_TRIGGER = gql`
  mutation UpsertWorkflowTrigger($object: workflow_triggers_insert_input!) {
    insert_workflow_triggers_one(object: $object, on_conflict: { constraint: workflow_triggers_pkey, update_columns: [trigger_type, config, is_active] }) {
      id
      trigger_type
    }
  }
`;

export const DELETE_WORKFLOW_TRIGGER = gql`
  mutation DeleteWorkflowTrigger($id: uuid!) {
    delete_workflow_triggers_by_pk(id: $id) {
      id
    }
  }
`;

export const TRIGGER_WORKFLOW_RUN = gql`
  mutation TriggerWorkflowRun($workflow_id: uuid!, $input: jsonb) {
    triggerWorkflowRun(workflow_id: $workflow_id, input: $input) {
      workflow_run_id
      status
      message
    }
  }
`;

export const APPROVE_STEP = gql`
  mutation ApproveStep($step_run_id: uuid!) {
    approveStep(step_run_id: $step_run_id) {
      success
      message
      workflow_run_id
    }
  }
`;

export const CREATE_ORG = gql`
  mutation CreateOrg($name: String!) {
    insert_organizations_one(object: { name: $name }) {
      id
      name
    }
  }
`;

export const ADD_ORG_MEMBER = gql`
  mutation AddOrgMember($org_id: uuid!, $user_id: uuid!, $role: String!) {
    insert_org_members_one(object: { org_id: $org_id, user_id: $user_id, role: $role }) {
      id
    }
  }
`;
