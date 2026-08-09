'use client';

import { useQuery } from '@apollo/client';
import { GET_ORG_USAGE_STATS, GET_ORG_WORKFLOWS } from '@/lib/graphql/queries';
import { useOrg } from '@/lib/org-context';
import { QuotaIndicator } from '@/components/QuotaIndicator';
import { RunStatusBadge } from '@/components/RunStatusBadge';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';

export default function Dashboard() {
  const { selectedOrg } = useOrg();
  
  const { data: statsData, loading: statsLoading } = useQuery(GET_ORG_USAGE_STATS, {
    variables: { orgId: selectedOrg?.id },
    skip: !selectedOrg?.id
  });
  
  const { data: workflowsData, loading: workflowsLoading } = useQuery(GET_ORG_WORKFLOWS, {
    variables: { orgId: selectedOrg?.id },
    skip: !selectedOrg?.id
  });

  if (!selectedOrg) return <div>Please select an organization.</div>;

  const stats = statsData?.org_usage_stats?.[0] || { quota_used: 0, quota_limit: 100, runs_this_month: 0 };
  const workflows = workflowsData?.workflows || [];

  return (
    <div className="animate-fade-in">
      <div className="topbar">
        <h1 className="m-0">Dashboard</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 mb-8">
        <QuotaIndicator used={stats.quota_used} limit={stats.quota_limit} />
        
        <div className="glass-card flex flex-col justify-center p-4 ml-4">
          <span className="text-sm text-secondary">Runs This Month</span>
          <span className="text-3xl font-bold mt-1">{stats.runs_this_month}</span>
        </div>
        
        <div className="glass-card flex flex-col justify-center p-4 ml-4">
          <span className="text-sm text-secondary">Active Workflows</span>
          <span className="text-3xl font-bold mt-1">{workflows.filter((w: any) => w.is_active).length}</span>
        </div>
      </div>

      <h2 className="text-xl mb-4">Recent Workflows</h2>
      {workflowsLoading ? (
        <div className="text-secondary">Loading workflows...</div>
      ) : workflows.length === 0 ? (
        <div className="glass-card text-center py-8 text-secondary">
          No workflows yet. <Link href="/workflows/new" className="text-indigo-400">Create one</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {workflows.map((workflow: any) => (
            <Link key={workflow.id} href={`/workflows/${workflow.id}`} className="block">
              <div className="glass-card h-full flex flex-col hover:border-indigo-500/50">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-lg m-0 truncate">{workflow.name}</h3>
                  {workflow.is_active ? 
                    <span className="w-2 h-2 rounded-full bg-success"></span> : 
                    <span className="w-2 h-2 rounded-full bg-secondary"></span>
                  }
                </div>
                <p className="text-sm text-secondary line-clamp-2 mb-4 flex-grow">{workflow.description}</p>
                
                <div className="flex justify-between items-center mt-auto pt-4 border-t border-white/5">
                  <div className="text-xs text-secondary">
                    {workflow.steps?.length || 0} steps
                  </div>
                  {workflow.runs && workflow.runs.length > 0 ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-secondary">
                        {formatDistanceToNow(new Date(workflow.runs[0].created_at), { addSuffix: true })}
                      </span>
                      <RunStatusBadge status={workflow.runs[0].status} />
                    </div>
                  ) : (
                    <span className="text-xs text-secondary">Never run</span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
