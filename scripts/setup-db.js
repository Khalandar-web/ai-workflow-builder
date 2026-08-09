const fs = require('fs');
const path = require('path');

const HASURA_ENDPOINT = 'http://localhost:1337/v1/query';
const ADMIN_SECRET = 'nhost-admin-secret';

async function setupDatabase() {
  console.log('Waiting for Hasura to be ready at http://localhost:1337 ...');
  
  // 1. Wait for Hasura healthcheck
  let ready = false;
  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch('http://localhost:1337/healthz');
      if (res.ok) {
        ready = true;
        break;
      }
    } catch (e) {}
    await new Promise(r => setTimeout(r, 2000));
  }

  if (!ready) {
    console.error('Hasura did not become ready in time.');
    process.exit(1);
  }

  console.log('Hasura is online! Applying SQL migration...');

  // 2. Read up.sql
  const sqlPath = path.join(__dirname, '..', 'nhost', 'migrations', 'default', '1_init_schema', 'up.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');

  // Execute SQL via Hasura /v1/query API
  const queryRes = await fetch(HASURA_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-hasura-admin-secret': ADMIN_SECRET,
    },
    body: JSON.stringify({
      type: 'run_sql',
      args: {
        source: 'default',
        sql: sql,
        cascade: true,
      },
    }),
  });

  const queryData = await queryRes.json();
  console.log('SQL Migration Result:', queryData);

  // 3. Track all tables
  const tables = [
    'organizations',
    'org_members',
    'workflows',
    'workflow_steps',
    'workflow_triggers',
    'workflow_runs',
    'step_runs',
    'notifications',
    'watched_records',
    'org_usage_stats'
  ];

  console.log('Tracking tables in Hasura...');
  for (const table of tables) {
    await fetch('http://localhost:1337/v1/metadata', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-hasura-admin-secret': ADMIN_SECRET,
      },
      body: JSON.stringify({
        type: 'pg_track_table',
        args: {
          source: 'default',
          table: { schema: 'public', name: table },
        },
      }),
    });
  }

  console.log('Database and Hasura setup complete!');
}

setupDatabase().catch(err => {
  console.error('Error setting up database:', err);
});
