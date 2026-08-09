const ADMIN_SECRET = 'nhost-admin-secret';
const METADATA_URL = 'http://localhost:1337/v1/metadata';

async function meta(body) {
  const res = await fetch(METADATA_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-hasura-admin-secret': ADMIN_SECRET },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (data.code && !data.message?.includes('already exists') && data.code !== 'already-tracked' && data.code !== 'already-exists') {
    console.error(`  ERR ${body.type}:`, data.message || data.error);
  }
  return data;
}

async function setupActions() {
  console.log('Setting up Hasura Actions...\n');

  // 1. Create custom types
  const customTypes = {
    type: 'set_custom_types',
    args: {
      objects: [
        {
          name: 'TriggerRunOutput',
          fields: [
            { name: 'workflow_run_id', type: 'uuid' },
            { name: 'status', type: 'String!' },
            { name: 'message', type: 'String' }
          ]
        },
        {
          name: 'ApproveStepOutput',
          fields: [
            { name: 'success', type: 'Boolean!' },
            { name: 'message', type: 'String!' },
            { name: 'workflow_run_id', type: 'uuid' }
          ]
        }
      ]
    }
  };
  await meta(customTypes);
  console.log('  Created custom types');

  // 2. Create triggerWorkflowRun action
  const triggerAction = {
    type: 'create_action',
    args: {
      name: 'triggerWorkflowRun',
      definition: {
        kind: 'synchronous',
        handler: 'http://host.docker.internal:3001/trigger-workflow-run',
        forward_client_headers: true,
        arguments: [
          { name: 'workflow_id', type: 'uuid!' },
          { name: 'input', type: 'jsonb' }
        ],
        output_type: 'TriggerRunOutput'
      }
    }
  };
  await meta(triggerAction);
  console.log('  Created triggerWorkflowRun action');

  // 3. Create approveStep action
  const approveAction = {
    type: 'create_action',
    args: {
      name: 'approveStep',
      definition: {
        kind: 'synchronous',
        handler: 'http://host.docker.internal:3001/approve-step',
        forward_client_headers: true,
        arguments: [
          { name: 'step_run_id', type: 'uuid!' }
        ],
        output_type: 'ApproveStepOutput'
      }
    }
  };
  await meta(approveAction);
  console.log('  Created approveStep action');

  // 4. Set permissions for actions (allow 'user' role)
  const triggerPerm = {
    type: 'create_action_permission',
    args: {
      action: 'triggerWorkflowRun',
      role: 'user'
    }
  };
  await meta(triggerPerm);

  const approvePerm = {
    type: 'create_action_permission',
    args: {
      action: 'approveStep',
      role: 'user'
    }
  };
  await meta(approvePerm);
  console.log('  Set action permissions for user role');

  console.log('\n✅ Done! Actions configured.');
}

setupActions().catch(console.error);
