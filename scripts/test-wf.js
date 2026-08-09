const HASURA_URL = 'http://localhost:1337/v1/graphql';
const ADMIN_SECRET = 'nhost-admin-secret';
const USER_ID = 'c148ce4b-742a-4ad4-ac25-c8fe886c93ac'; // Alice

async function test() {
  const query = `
    query { 
      workflows_by_pk(id: "93786760-bae5-4ee4-be08-6d9bb2e66750") { 
        id 
        name 
        steps { id name }
        triggers { id }
        runs { id }
      } 
    }
  `;
  const res = await fetch(HASURA_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-hasura-admin-secret': ADMIN_SECRET,
      'x-hasura-role': 'user',
      'x-hasura-user-id': USER_ID
    },
    body: JSON.stringify({ query })
  });
  const data = await res.json();
  console.log(JSON.stringify(data, null, 2));
}

test().catch(console.error);
