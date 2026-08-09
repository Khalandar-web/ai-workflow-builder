const HASURA_ENDPOINT = 'http://localhost:1337/v1/graphql';
const ADMIN_SECRET = 'nhost-admin-secret';

async function adminQuery(query, variables = {}) {
  const res = await fetch(HASURA_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-hasura-admin-secret': ADMIN_SECRET,
    },
    body: JSON.stringify({ query, variables }),
  });
  const data = await res.json();
  if (data.errors) {
    console.error('GraphQL Error:', JSON.stringify(data.errors, null, 2));
  }
  return data.data;
}

async function seed() {
  console.log('🌱 Seeding demo data...\n');

  // 1. Create demo users
  console.log('Creating demo users...');
  const userRes = await adminQuery(`
    mutation {
      u1: insert_users_one(object: { email: "alice@demo.com", display_name: "Alice (Owner)" }, on_conflict: { constraint: users_email_key, update_columns: [display_name] }) { id email }
      u2: insert_users_one(object: { email: "bob@demo.com", display_name: "Bob (Editor)" }, on_conflict: { constraint: users_email_key, update_columns: [display_name] }) { id email }
      u3: insert_users_one(object: { email: "charlie@demo.com", display_name: "Charlie (Viewer)" }, on_conflict: { constraint: users_email_key, update_columns: [display_name] }) { id email }
    }
  `);

  // Try with schema prefix if needed
  let users = userRes;
  if (!users) {
    console.log('Trying with auth schema prefix...');
    const userRes2 = await adminQuery(`
      mutation {
        insert_auth_users(objects: [
          { email: "alice@demo.com", display_name: "Alice (Owner)" },
          { email: "bob@demo.com", display_name: "Bob (Editor)" },
          { email: "charlie@demo.com", display_name: "Charlie (Viewer)" }
        ], on_conflict: { constraint: users_email_key, update_columns: [display_name] }) {
          returning { id email display_name }
        }
      }
    `);
    users = userRes2;
  }

  console.log('Users:', JSON.stringify(users, null, 2));

  // Get user IDs
  const getUsersRes = await adminQuery(`
    query { auth_users { id email display_name } }
  `) || await adminQuery(`
    query { users { id email display_name } }
  `);
  
  console.log('Fetched users:', JSON.stringify(getUsersRes, null, 2));
  
  const allUsers = getUsersRes?.auth_users || getUsersRes?.users || [];
  const alice = allUsers.find(u => u.email === 'alice@demo.com');
  const bob = allUsers.find(u => u.email === 'bob@demo.com');
  
  if (!alice || !bob) {
    console.error('Could not find demo users. Listing tracked tables...');
    // List what's tracked
    const tablesRes = await fetch('http://localhost:1337/v1/metadata', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-hasura-admin-secret': ADMIN_SECRET },
      body: JSON.stringify({ type: 'export_metadata', args: {} }),
    });
    const meta = await tablesRes.json();
    const trackedTables = meta.sources?.[0]?.tables?.map(t => `${t.table.schema}.${t.table.name}`) || [];
    console.log('Tracked tables:', trackedTables);
    
    // Try direct SQL insert
    console.log('\nTrying direct SQL insert...');
    const sqlRes = await fetch('http://localhost:1337/v1/query', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-hasura-admin-secret': ADMIN_SECRET },
      body: JSON.stringify({
        type: 'run_sql',
        args: {
          source: 'default',
          sql: `
            INSERT INTO auth.users (email, display_name) VALUES 
              ('alice@demo.com', 'Alice (Owner)'),
              ('bob@demo.com', 'Bob (Editor)'),
              ('charlie@demo.com', 'Charlie (Viewer)')
            ON CONFLICT (email) DO UPDATE SET display_name = EXCLUDED.display_name
            RETURNING id, email, display_name;
          `
        }
      }),
    });
    const sqlData = await sqlRes.json();
    console.log('SQL Result:', JSON.stringify(sqlData, null, 2));
    return;
  }

  // 2. Create Org A
  console.log('\nCreating Org A...');
  const orgRes = await adminQuery(`
    mutation($name: String!) {
      insert_organizations_one(object: { name: $name }) { id name }
    }
  `, { name: 'Acme AI Labs' });
  const orgA = orgRes?.insert_organizations_one;
  console.log('Org A:', orgA);

  if (!orgA) {
    console.error('Failed to create org');
    return;
  }

  // 3. Add members
  console.log('\nAdding org members...');
  await adminQuery(`
    mutation($objects: [org_members_insert_input!]!) {
      insert_org_members(objects: $objects, on_conflict: { constraint: org_members_org_id_user_id_key, update_columns: [role] }) { affected_rows }
    }
  `, {
    objects: [
      { org_id: orgA.id, user_id: alice.id, role: 'owner' },
      { org_id: orgA.id, user_id: bob.id, role: 'editor' },
    ]
  });

  // 4. Create a demo workflow
  console.log('\nCreating demo workflow...');
  const wfRes = await adminQuery(`
    mutation($org_id: uuid!, $created_by: uuid!) {
      insert_workflows_one(object: {
        org_id: $org_id,
        name: "AI Content Pipeline",
        description: "Generates content with LLM, reviews it, and notifies team",
        created_by: $created_by
      }) { id name }
    }
  `, { org_id: orgA.id, created_by: alice.id });
  const workflow = wfRes?.insert_workflows_one;
  console.log('Workflow:', workflow);

  if (!workflow) return;

  // 5. Add steps
  console.log('\nAdding workflow steps...');
  await adminQuery(`
    mutation($objects: [workflow_steps_insert_input!]!) {
      insert_workflow_steps(objects: $objects) { affected_rows }
    }
  `, {
    objects: [
      { workflow_id: workflow.id, step_order: 1, name: 'Generate Content', step_type: 'llm_call', config: { system_prompt: 'You are a content writer.', user_prompt_template: 'Write a short blog post about: {{input}}' } },
      { workflow_id: workflow.id, step_order: 2, name: 'Quality Check', step_type: 'conditional_branch', config: { condition: { field: 'length', operator: 'gt', value: 10 }, if_true_skip: 0, if_false_skip: 1 } },
      { workflow_id: workflow.id, step_order: 3, name: 'Manager Approval', step_type: 'approval_gate', config: { required_role: 'owner', message: 'Please review the generated content before publishing.' } },
      { workflow_id: workflow.id, step_order: 4, name: 'Notify Team', step_type: 'notify', config: { channel: 'email', recipient: 'team@acme.com', subject_template: 'New content published', body_template: 'Content has been approved and published: {{input}}' } },
    ]
  });

  // 6. Add manual trigger
  console.log('\nAdding workflow trigger...');
  await adminQuery(`
    mutation($workflow_id: uuid!) {
      insert_workflow_triggers_one(object: {
        workflow_id: $workflow_id,
        trigger_type: "manual",
        config: {}
      }) { id }
    }
  `, { workflow_id: workflow.id });

  console.log('\n✅ Seed complete!');
  console.log('\nDemo accounts:');
  console.log('  alice@demo.com  - Owner of Acme AI Labs');
  console.log('  bob@demo.com    - Editor of Acme AI Labs');
  console.log('  charlie@demo.com - Viewer (no org yet)');
}

seed().catch(console.error);
