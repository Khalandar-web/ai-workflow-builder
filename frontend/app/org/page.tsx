'use client';

import { useQuery } from '@apollo/client';
import { GET_ORG_MEMBERS, GET_ORG_USAGE_STATS } from '@/lib/graphql/queries';
import { useOrg } from '@/lib/org-context';
import DashboardLayout from '@/app/dashboard/layout';
import { QuotaIndicator } from '@/components/QuotaIndicator';

export default function OrgSettingsPage() {
  const { selectedOrg, userRole } = useOrg();
  
  const { data: membersData, loading: membersLoading } = useQuery(GET_ORG_MEMBERS, {
    variables: { orgId: selectedOrg?.id },
    skip: !selectedOrg?.id
  });
  
  const { data: statsData } = useQuery(GET_ORG_USAGE_STATS, {
    variables: { orgId: selectedOrg?.id },
    skip: !selectedOrg?.id
  });

  if (!selectedOrg) return <DashboardLayout><div>Please select an organization.</div></DashboardLayout>;

  const members = membersData?.org_members || [];
  const stats = statsData?.org_usage_stats?.[0] || { quota_used: 0, quota_limit: 100, runs_this_month: 0 };

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto animate-fade-in">
        <div className="topbar">
          <h1 className="m-0">Organization Settings</h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="md:col-span-2">
            <div className="glass-card mb-8">
              <h2 className="text-xl mb-4 border-b border-white/10 pb-2">Organization Details</h2>
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-2xl font-bold border border-indigo-500/30">
                  {selectedOrg.name.charAt(0)}
                </div>
                <div>
                  <h3 className="text-lg m-0">{selectedOrg.name}</h3>
                  <div className="text-secondary text-sm font-mono mt-1">ID: {selectedOrg.id}</div>
                </div>
              </div>
            </div>

            <div className="glass-card">
              <div className="flex justify-between items-center mb-4 border-b border-white/10 pb-2">
                <h2 className="text-xl m-0">Members</h2>
                {userRole === 'owner' && (
                  <button className="btn btn-primary text-sm py-1 px-3">Invite Member</button>
                )}
              </div>
              
              {membersLoading ? (
                <div className="text-secondary">Loading members...</div>
              ) : (
                <div className="flex flex-col gap-3">
                  {members.map((member: any) => (
                    <div key={member.id} className="flex justify-between items-center p-3 bg-black/20 rounded-lg border border-white/5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
                          {member.user?.displayName?.charAt(0) || '?'}
                        </div>
                        <div>
                          <div className="font-medium text-sm">{member.user?.displayName || 'Unknown User'}</div>
                          <div className="text-xs text-secondary">{member.user?.email || ''}</div>
                        </div>
                      </div>
                      <span className={`badge badge-${member.role}`}>{member.role}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-6">
            <div className="glass-card">
              <h2 className="text-lg mb-4 border-b border-white/10 pb-2">Usage & Billing</h2>
              <QuotaIndicator used={stats.quota_used} limit={stats.quota_limit} />
              
              <div className="mt-4 text-sm text-secondary">
                <div className="flex justify-between mb-2">
                  <span>Runs this month</span>
                  <span className="text-primary">{stats.runs_this_month}</span>
                </div>
                <div className="flex justify-between">
                  <span>Avg run duration</span>
                  <span className="text-primary">{stats.avg_run_duration_seconds}s</span>
                </div>
              </div>
              
              {userRole === 'owner' && (
                <button className="btn btn-secondary w-full mt-6 text-sm">Upgrade Plan</button>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
