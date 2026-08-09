// Test the exact same query the frontend OrgSelector uses
const HASURA_URL = 'http://localhost:1337/v1/graphql';
const ADMIN_SECRET = 'nhost-admin-secret';

// Alice's user ID from the seed
async function findAlice() {
  const res = await fetch(HASURA_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-hasura-admin-secret': ADMIN_SECRET,
    },
    body: JSON.stringify({
      query: `query { auth_users(where: {email: {_eq: "alice@demo.com"}}) { id email display_name } }`
    }),
  });
  const data = await res.json();
  return data.data.auth_users[0];
}

async function testAsUser(userId) {
  console.log(`\nTesting as user: ${userId}\n`);
  
  // Test 1: org_members query (what OrgSelector uses)
  console.log('--- Test 1: GET_MY_ORGS (org_members) ---');
  const r1 = await fetch(HASURA_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-hasura-admin-secret': ADMIN_SECRET,
      'x-hasura-role': 'user',
      'x-hasura-user-id': userId,
    },
    body: JSON.stringify({
      query: `query { org_members { id role organization { id name quota_limit quota_used } } }`
    }),
  });
  const d1 = await r1.json();
  console.log(JSON.stringify(d1, null, 2));

  // Test 2: workflows query
  console.log('\n--- Test 2: GET_ORG_WORKFLOWS ---');
  const orgId = d1.data?.org_members?.[0]?.organization?.id;
  if (orgId) {
    const r2 = await fetch(HASURA_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-hasura-admin-secret': ADMIN_SECRET,
        'x-hasura-role': 'user',
        'x-hasura-user-id': userId,
      },
      body: JSON.stringify({
        query: `query($orgId: uuid!) { workflows(where: {org_id: {_eq: $orgId}}) { id name description is_active steps(order_by: {step_order: asc}) { id step_order name step_type } triggers { id trigger_type } runs(limit: 1, order_by: {created_at: desc}) { id status } } }`,
        variables: { orgId }
      }),
    });
    const d2 = await r2.json();
    console.log(JSON.stringify(d2, null, 2));
  } else {
    console.log('No org found!');
  }

  // Test 3: org_usage_stats
  console.log('\n--- Test 3: org_usage_stats ---');
  const r3 = await fetch(HASURA_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-hasura-admin-secret': ADMIN_SECRET,
      'x-hasura-role': 'user',
      'x-hasura-user-id': userId,
    },
    body: JSON.stringify({
      query: `query { org_usage_stats { org_id org_name quota_limit quota_used runs_this_month } }`
    }),
  });
  const d3 = await r3.json();
  console.log(JSON.stringify(d3, null, 2));
}

async function main() {
  const alice = await findAlice();
  console.log('Alice:', alice);
  await testAsUser(alice.id);
}

main().catch(console.error);
