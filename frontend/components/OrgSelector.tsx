'use client';

import { useQuery } from '@apollo/client';
import { GET_MY_ORGS } from '@/lib/graphql/queries';
import { useOrg } from '@/lib/org-context';
import { useEffect } from 'react';

export function OrgSelector() {
  const { data, loading, error } = useQuery(GET_MY_ORGS);
  const { selectedOrg, setSelectedOrg } = useOrg();

  useEffect(() => {
    if (data?.org_members && data.org_members.length > 0 && !selectedOrg) {
      const firstOrg = data.org_members[0];
      setSelectedOrg(firstOrg.organization, firstOrg.role);
    }
  }, [data, selectedOrg, setSelectedOrg]);

  if (loading) return <div className="text-secondary text-sm">Loading orgs...</div>;
  if (error) return <div className="text-red-500 text-sm">Error: {error.message}</div>;
  if (!data?.org_members?.length) return <div className="text-secondary text-sm">No organizations found.</div>;

  return (
    <div className="flex flex-col gap-2">
      <label className="form-label mb-0" style={{ fontSize: '0.8rem' }}>Organization</label>
      <select 
        className="form-select"
        style={{ padding: '0.4rem 0.75rem', fontSize: '0.9rem' }}
        value={selectedOrg?.id || ''}
        onChange={(e) => {
          const selected = data.org_members.find((m: any) => m.organization.id === e.target.value);
          if (selected) {
            setSelectedOrg(selected.organization, selected.role);
          }
        }}
      >
        {data.org_members.map((member: any) => (
          <option key={member.id} value={member.organization.id}>
            {member.organization.name}
          </option>
        ))}
      </select>
    </div>
  );
}
