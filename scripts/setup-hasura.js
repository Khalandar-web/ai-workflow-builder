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

async function setup() {
  console.log('Setting up Hasura relationships & permissions...\n');

  // ===== RELATIONSHIPS =====

  const rels = [
    // org_members relationships
    { type: 'pg_create_object_relationship', args: { source: 'default', table: 'org_members', name: 'organization', using: { foreign_key_constraint_on: 'org_id' } } },
    { type: 'pg_create_object_relationship', args: { source: 'default', table: 'org_members', name: 'user', using: { foreign_key_constraint_on: 'user_id' } } },
    // organizations -> members
    { type: 'pg_create_array_relationship', args: { source: 'default', table: 'organizations', name: 'members', using: { foreign_key_constraint_on: { table: 'org_members', column: 'org_id' } } } },
    // workflows relationships
    { type: 'pg_create_object_relationship', args: { source: 'default', table: 'workflows', name: 'organization', using: { foreign_key_constraint_on: 'org_id' } } },
    { type: 'pg_create_array_relationship', args: { source: 'default', table: 'workflows', name: 'steps', using: { foreign_key_constraint_on: { table: 'workflow_steps', column: 'workflow_id' } } } },
    { type: 'pg_create_array_relationship', args: { source: 'default', table: 'workflows', name: 'triggers', using: { foreign_key_constraint_on: { table: 'workflow_triggers', column: 'workflow_id' } } } },
    { type: 'pg_create_array_relationship', args: { source: 'default', table: 'workflows', name: 'runs', using: { foreign_key_constraint_on: { table: 'workflow_runs', column: 'workflow_id' } } } },
    // workflow_steps -> workflow
    { type: 'pg_create_object_relationship', args: { source: 'default', table: 'workflow_steps', name: 'workflow', using: { foreign_key_constraint_on: 'workflow_id' } } },
    // workflow_triggers -> workflow
    { type: 'pg_create_object_relationship', args: { source: 'default', table: 'workflow_triggers', name: 'workflow', using: { foreign_key_constraint_on: 'workflow_id' } } },
    // workflow_runs -> workflow
    { type: 'pg_create_object_relationship', args: { source: 'default', table: 'workflow_runs', name: 'workflow', using: { foreign_key_constraint_on: 'workflow_id' } } },
    { type: 'pg_create_array_relationship', args: { source: 'default', table: 'workflow_runs', name: 'step_runs', using: { foreign_key_constraint_on: { table: 'step_runs', column: 'workflow_run_id' } } } },
    // step_runs relationships
    { type: 'pg_create_object_relationship', args: { source: 'default', table: 'step_runs', name: 'workflow_run', using: { foreign_key_constraint_on: 'workflow_run_id' } } },
    { type: 'pg_create_object_relationship', args: { source: 'default', table: 'step_runs', name: 'workflow_step', using: { foreign_key_constraint_on: 'workflow_step_id' } } },
  ];

  for (const rel of rels) {
    await meta(rel);
    console.log(`  rel: ${rel.args.table}.${rel.args.name}`);
  }

  // ===== PERMISSIONS =====
  console.log('\nSetting permissions...');

  const memberFilter = { user_id: { _eq: 'X-Hasura-User-Id' } };
  const orgMemberFilter = { organization: { members: memberFilter } };
  const ownerEditorFilter = { organization: { members: { _and: [ memberFilter, { role: { _in: ['owner','editor'] } } ] } } };
  const ownerOnlyFilter = { organization: { members: { _and: [ memberFilter, { role: { _eq: 'owner' } } ] } } };
  const wfOrgFilter = { workflow: { organization: { members: memberFilter } } };
  const wfOwnerEditorFilter = { workflow: { organization: { members: { _and: [ memberFilter, { role: { _in: ['owner','editor'] } } ] } } } };
  const stepRunFilter = { workflow_run: { workflow: { organization: { members: memberFilter } } } };

  const perms = [
    // org_members: see own memberships
    { type: 'pg_create_select_permission', args: { source: 'default', table: 'org_members', role: 'user', permission: {
      columns: '*', filter: memberFilter
    }}},
    // org_members: insert (for adding members)
    { type: 'pg_create_insert_permission', args: { source: 'default', table: 'org_members', role: 'user', permission: {
      check: {}, columns: ['org_id','user_id','role']
    }}},

    // organizations: see orgs user belongs to
    { type: 'pg_create_select_permission', args: { source: 'default', table: 'organizations', role: 'user', permission: {
      columns: '*', filter: { members: memberFilter }
    }}},
    // organizations: insert (creating new orgs)
    { type: 'pg_create_insert_permission', args: { source: 'default', table: 'organizations', role: 'user', permission: {
      check: {}, columns: ['name']
    }}},

    // workflows: see via org membership
    { type: 'pg_create_select_permission', args: { source: 'default', table: 'workflows', role: 'user', permission: {
      columns: '*', filter: orgMemberFilter
    }}},
    { type: 'pg_create_insert_permission', args: { source: 'default', table: 'workflows', role: 'user', permission: {
      check: orgMemberFilter, columns: ['org_id','name','description','is_active','created_by']
    }}},
    { type: 'pg_create_update_permission', args: { source: 'default', table: 'workflows', role: 'user', permission: {
      filter: ownerEditorFilter, columns: ['name','description','is_active']
    }}},
    { type: 'pg_create_delete_permission', args: { source: 'default', table: 'workflows', role: 'user', permission: {
      filter: ownerOnlyFilter
    }}},

    // workflow_steps
    { type: 'pg_create_select_permission', args: { source: 'default', table: 'workflow_steps', role: 'user', permission: {
      columns: '*', filter: wfOrgFilter
    }}},
    { type: 'pg_create_insert_permission', args: { source: 'default', table: 'workflow_steps', role: 'user', permission: {
      check: wfOrgFilter, columns: ['workflow_id','step_order','name','step_type','config']
    }}},
    { type: 'pg_create_update_permission', args: { source: 'default', table: 'workflow_steps', role: 'user', permission: {
      filter: wfOwnerEditorFilter, columns: ['name','step_type','config','step_order']
    }}},
    { type: 'pg_create_delete_permission', args: { source: 'default', table: 'workflow_steps', role: 'user', permission: {
      filter: wfOwnerEditorFilter
    }}},

    // workflow_triggers
    { type: 'pg_create_select_permission', args: { source: 'default', table: 'workflow_triggers', role: 'user', permission: {
      columns: '*', filter: wfOrgFilter
    }}},
    { type: 'pg_create_insert_permission', args: { source: 'default', table: 'workflow_triggers', role: 'user', permission: {
      check: wfOrgFilter, columns: ['workflow_id','trigger_type','config','is_active']
    }}},

    // workflow_runs: see via org
    { type: 'pg_create_select_permission', args: { source: 'default', table: 'workflow_runs', role: 'user', permission: {
      columns: '*', filter: wfOrgFilter
    }}},

    // step_runs: see via org
    { type: 'pg_create_select_permission', args: { source: 'default', table: 'step_runs', role: 'user', permission: {
      columns: '*', filter: stepRunFilter
    }}},

    // notifications, watched_records, org_usage_stats
    { type: 'pg_create_select_permission', args: { source: 'default', table: 'notifications', role: 'user', permission: {
      columns: '*', filter: {}
    }}},
    { type: 'pg_create_select_permission', args: { source: 'default', table: 'watched_records', role: 'user', permission: {
      columns: '*', filter: {}
    }}},
    { type: 'pg_create_select_permission', args: { source: 'default', table: 'org_usage_stats', role: 'user', permission: {
      columns: '*', filter: {}
    }}},
  ];

  for (const perm of perms) {
    await meta(perm);
    console.log(`  perm: ${perm.type.replace('pg_create_','')} on ${perm.args.table}`);
  }

  console.log('\n✅ Done! All relationships and permissions configured.');
}

setup().catch(console.error);
