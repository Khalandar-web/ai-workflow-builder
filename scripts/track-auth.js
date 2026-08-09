const ADMIN_SECRET = 'nhost-admin-secret';

async function trackAuthUsers() {
  const res = await fetch('http://localhost:1337/v1/metadata', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-hasura-admin-secret': ADMIN_SECRET,
    },
    body: JSON.stringify({
      type: 'pg_track_table',
      args: {
        source: 'default',
        table: { schema: 'auth', name: 'users' },
      },
    }),
  });
  const data = await res.json();
  console.log('Track auth.users:', JSON.stringify(data));

  // Also set up select permissions for auth.users so we can query user info
  const permRes = await fetch('http://localhost:1337/v1/metadata', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-hasura-admin-secret': ADMIN_SECRET,
    },
    body: JSON.stringify({
      type: 'pg_create_select_permission',
      args: {
        source: 'default',
        table: { schema: 'auth', name: 'users' },
        role: 'user',
        permission: {
          columns: ['id', 'email', 'display_name'],
          filter: {},
        },
      },
    }),
  });
  console.log('Set auth.users permissions:', JSON.stringify(await permRes.json()));

  // Set up insert permissions too for signup
  const insertRes = await fetch('http://localhost:1337/v1/metadata', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-hasura-admin-secret': ADMIN_SECRET,
    },
    body: JSON.stringify({
      type: 'pg_create_insert_permission',
      args: {
        source: 'default',
        table: { schema: 'auth', name: 'users' },
        role: 'user',
        permission: {
          check: {},
          columns: ['email', 'display_name'],
        },
      },
    }),
  });
  console.log('Set auth.users insert permissions:', JSON.stringify(await insertRes.json()));
}

trackAuthUsers().catch(console.error);
