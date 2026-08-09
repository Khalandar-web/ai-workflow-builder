'use client';

import { useQuery } from '@apollo/client';
import { GET_ORG_WORKFLOWS } from '@/lib/graphql/queries';
import { useOrg } from '@/lib/org-context';
import Link from 'next/link';
import { RunStatusBadge } from '@/components/RunStatusBadge';
import { formatDistanceToNow } from 'date-fns';
import DashboardLayout from '@/app/dashboard/layout';

export default function WorkflowsPage() {
  const { selectedOrg, userRole } = useOrg();
  
  const { data, loading } = useQuery(GET_ORG_WORKFLOWS, {
    variables: { orgId: selectedOrg?.id },
    skip: !selectedOrg?.id
  });

  if (!selectedOrg) return <DashboardLayout><div>Please select an organization.</div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="animate-fade-in">
        <div className="topbar">
          <h1 className="m-0">Workflows</h1>
          {userRole !== 'viewer' && (
            <Link href="/workflows/new" className="btn btn-primary">
              <span className="mr-2">➕</span> New Workflow
            </Link>
          )}
        </div>

        {loading ? (
          <div className="text-secondary">Loading workflows...</div>
        ) : !data?.workflows?.length ? (
          <div className="glass-card text-center py-12 text-secondary">
            <div className="text-4xl mb-4">⚡</div>
            <h3 className="text-xl mb-2 text-primary">No workflows yet</h3>
            <p className="mb-6">Create your first workflow to automate your AI processes.</p>
            {userRole !== 'viewer' && (
              <Link href="/workflows/new" className="btn btn-primary">Create Workflow</Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
            {data.workflows.map((workflow: any) => (
              <Link key={workflow.id} href={`/workflows/${workflow.id}`} className="block">
                <div className="glass-card h-full flex flex-col hover:border-indigo-500/50">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-lg m-0 truncate">{workflow.name}</h3>
                    {workflow.is_active ? 
                      <span className="badge bg-success/20 text-success border border-success/30">Active</span> : 
                      <span className="badge bg-secondary/20 text-secondary border border-secondary/30">Inactive</span>
                    }
                  </div>
                  <p className="text-sm text-secondary line-clamp-2 mb-4 flex-grow">{workflow.description}</p>
                  
                  <div className="flex flex-wrap gap-2 mb-4">
                    {workflow.triggers.map((t: any) => (
                      <span key={t.id} className="text-xs bg-black/20 px-2 py-1 rounded border border-white/5">
                        {t.trigger_type}
                      </span>
                    ))}
                  </div>

                  <div className="flex justify-between items-center mt-auto pt-4 border-t border-white/5">
                    <div className="text-xs text-secondary">
                      {workflow.steps?.length || 0} steps
                    </div>
                    {workflow.runs && workflow.runs.length > 0 ? (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-secondary hidden sm:inline">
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
    </DashboardLayout>
  );
}
