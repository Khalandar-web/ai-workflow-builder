import { adminQuery } from './graphql';

export async function getUserOrgRole(userId: string, orgId: string): Promise<string | null> {
  const query = `
    query GetUserOrgRole($userId: uuid!, $orgId: uuid!) {
      org_members(where: { user_id: { _eq: $userId }, org_id: { _eq: $orgId } }) {
        role
      }
    }
  `;

  try {
    const data = await adminQuery(query, { userId, orgId });
    if (data.org_members && data.org_members.length > 0) {
      return data.org_members[0].role;
    }
    return null;
  } catch (error) {
    console.error('Error fetching user org role:', error);
    return null;
  }
}
