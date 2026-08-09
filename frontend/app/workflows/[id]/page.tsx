'use client';

import { useQuery, useMutation } from '@apollo/client';
import { GET_WORKFLOW } from '@/lib/graphql/queries';
import { TRIGGER_WORKFLOW_RUN } from '@/lib/graphql/mutations';
import { useOrg } from '@/lib/org-context';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/app/dashboard/layout';
import { StepCard } from '@/components/StepCard';
import { RunStatusBadge } from '@/components/RunStatusBadge';
import Link from 'next/link';

import { use } from 'react';

export default function WorkflowEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const { userRole } = useOrg();
  const router = useRouter();
  
  const { data, loading, error, refetch } = useQuery(GET_WORKFLOW, {
    variables: { id: resolvedParams.id },
  });

  const [triggerRun, { loading: runLoading }] = useMutation(TRIGGER_WORKFLOW_RUN);

  const handleRun = async () => {
    try {
      const { data: runData } = await triggerRun({
        variables: { workflow_id: resolvedParams.id, input: {} }
      });
      if (runData?.triggerWorkflowRun?.workflow_run_id) {
        router.push(`/workflows/${resolvedParams.id}/runs/${runData.triggerWorkflowRun.workflow_run_id}`);
      }
    } catch (e) {
      console.error(e);
      alert('Failed to trigger run');
    }
  };

  if (loading) return <DashboardLayout><div>Loading...</div></DashboardLayout>;
  if (error) return <DashboardLayout><div className="text-red-500 p-8">GraphQL Error: {error.message}</div></DashboardLayout>;
  if (!data?.workflows_by_pk) return <DashboardLayout><div className="p-8">Workflow not found: {resolvedParams.id}</div></DashboardLayout>;

  const workflow = data.workflows_by_pk;
  const isEditor = userRole === 'owner' || userRole === 'editor';

  return (
    <DashboardLayout>
      <div className="animate-fade-in">
        <div className="topbar">
          <div>
            <h1 className="m-0 text-2xl flex items-center gap-3">
              {workflow.name}
              <span className={`badge ${workflow.is_active ? 'bg-success/20 text-success' : 'bg-secondary/20 text-secondary'}`}>
                {workflow.is_active ? 'Active' : 'Inactive'}
              </span>
            </h1>
            <p className="text-secondary mt-1">{workflow.description}</p>
          </div>
          <div className="flex gap-3">
            {isEditor && (
              <button className="btn btn-primary bg-indigo-600 hover:bg-indigo-500" onClick={handleRun} disabled={runLoading}>
                <span className="mr-2">▶️</span> {runLoading ? 'Starting...' : 'Run Now'}
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="col-span-2 builder-container bg-black/10 rounded-xl border border-white/5 p-6">
            <h2 className="text-xl mb-6 self-start w-full border-b border-white/10 pb-2">Workflow Steps</h2>
            
            {workflow.steps.length === 0 ? (
              <div className="text-secondary text-center py-8 w-full">
                No steps defined yet.
              </div>
            ) : (
              workflow.steps.map((step: any, index: number) => (
                <div key={step.id} className="w-full flex flex-col items-center">
                  <StepCard 
                    step={step} 
                    isEditor={isEditor}
                    isFirst={index === 0}
                    isLast={index === workflow.steps.length - 1}
                  />
                  {index < workflow.steps.length - 1 && (
                    <div className="step-connector"></div>
                  )}
                </div>
              ))
            )}
            
            {isEditor && (
              <div className="mt-8">
                <button className="btn btn-secondary border-dashed border-2">
                  <span className="mr-2">➕</span> Add Step
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-6">
            <div className="glass-card">
              <h3 className="text-lg mb-4 border-b border-white/10 pb-2">Triggers</h3>
              {workflow.triggers.length === 0 ? (
                <div className="text-sm text-secondary">No triggers configured.</div>
              ) : (
                <div className="flex flex-col gap-3">
                  {workflow.triggers.map((t: any) => (
                    <div key={t.id} className="bg-black/20 p-3 rounded border border-white/5 flex justify-between items-center">
                      <div>
                        <div className="text-sm font-medium">{t.trigger_type}</div>
                        <div className="text-xs text-secondary font-mono">{JSON.stringify(t.config)}</div>
                      </div>
                      <span className={`w-2 h-2 rounded-full ${t.is_active ? 'bg-success' : 'bg-secondary'}`}></span>
                    </div>
                  ))}
                </div>
              )}
              {isEditor && (
                <button className="btn btn-ghost text-sm w-full mt-3 border border-dashed border-white/10">Add Trigger</button>
              )}
            </div>

            <div className="glass-card">
              <h3 className="text-lg mb-4 border-b border-white/10 pb-2 flex justify-between">
                Recent Runs
                <Link href={`/workflows/${workflow.id}/runs`} className="text-sm text-indigo-400 hover:text-indigo-300">View All</Link>
              </h3>
              {workflow.runs.length === 0 ? (
                <div className="text-sm text-secondary">No runs recorded yet.</div>
              ) : (
                <div className="flex flex-col gap-2">
                  {workflow.runs.map((run: any) => (
                    <Link key={run.id} href={`/workflows/${workflow.id}/runs/${run.id}`} className="block hover:bg-white/5 p-2 rounded transition-colors">
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-secondary font-mono">
                          {new Date(run.created_at).toLocaleString()}
                        </span>
                        <RunStatusBadge status={run.status} />
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
