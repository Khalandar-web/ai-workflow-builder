'use client';

import { useSubscription, useMutation, useQuery } from '@apollo/client';
import { STEP_RUN_PROGRESS, WORKFLOW_RUN_STATUS } from '@/lib/graphql/subscriptions';
import { APPROVE_STEP } from '@/lib/graphql/mutations';
import { GET_WORKFLOW } from '@/lib/graphql/queries';
import { useOrg } from '@/lib/org-context';
import DashboardLayout from '@/app/dashboard/layout';
import { RunStatusBadge } from '@/components/RunStatusBadge';

import { use } from 'react';

export default function LiveRunViewer({ params }: { params: Promise<{ id: string, runId: string }> }) {
  const resolvedParams = use(params);
  const { userRole } = useOrg();
  
  const { data: workflowData } = useQuery(GET_WORKFLOW, { variables: { id: resolvedParams.id } });
  
  const { data: runStatusData } = useSubscription(WORKFLOW_RUN_STATUS, {
    variables: { workflowRunId: resolvedParams.runId }
  });
  
  const { data: stepRunsData } = useSubscription(STEP_RUN_PROGRESS, {
    variables: { workflowRunId: resolvedParams.runId }
  });

  const [approveStep, { loading: approveLoading }] = useMutation(APPROVE_STEP);

  const handleApprove = async (stepRunId: string) => {
    try {
      await approveStep({ variables: { step_run_id: stepRunId } });
    } catch (e) {
      console.error(e);
      alert('Failed to approve step');
    }
  };

  const workflow = workflowData?.workflows_by_pk;
  const runStatus = runStatusData?.workflow_runs_by_pk;
  const stepRuns = stepRunsData?.step_runs || [];

  if (!workflow || !runStatus) {
    return <DashboardLayout><div className="flex justify-center items-center h-64">Loading run data...</div></DashboardLayout>;
  }

  const getStepIcon = (type: string) => {
    switch(type) {
      case 'llm_call': return '🤖';
      case 'http_request': return '🌐';
      case 'db_write': return '💾';
      case 'notify': return '🔔';
      case 'conditional_branch': return '🔀';
      case 'approval_gate': return '✋';
      default: return '⚙️';
    }
  };

  const getTimelineClass = (status: string) => {
    if (status === 'completed') return 'completed active';
    if (status === 'running') return 'active';
    if (status === 'failed') return 'failed active';
    if (status === 'paused') return 'paused active';
    return '';
  };

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto animate-fade-in">
        <div className="glass-card mb-8">
          <div className="flex justify-between items-center mb-4">
            <div>
              <div className="text-sm text-secondary mb-1">Workflow Run</div>
              <h1 className="text-2xl m-0">{workflow.name}</h1>
            </div>
            <div className="text-right">
              <div className="text-sm text-secondary mb-2 font-mono">{resolvedParams.runId}</div>
              <RunStatusBadge status={runStatus.status} pulse={runStatus.status === 'running'} />
            </div>
          </div>
          
          <div className="flex gap-8 text-sm mt-6 pt-4 border-t border-white/10">
            <div>
              <span className="text-secondary mr-2">Started:</span>
              <span className="font-mono">{new Date(runStatus.started_at).toLocaleString()}</span>
            </div>
            {runStatus.completed_at && (
              <div>
                <span className="text-secondary mr-2">Completed:</span>
                <span className="font-mono">{new Date(runStatus.completed_at).toLocaleString()}</span>
              </div>
            )}
          </div>
        </div>

        <h2 className="text-xl mb-6 px-2">Execution Timeline</h2>
        
        <div className="timeline">
          {stepRuns.map((stepRun: any) => (
            <div key={stepRun.id} className={`timeline-item ${getTimelineClass(stepRun.status)}`}>
              <div className="timeline-icon">
                {getStepIcon(stepRun.workflow_step.step_type)}
              </div>
              
              <div className="glass-card flex flex-col p-4 w-full transition-all">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-lg m-0 flex items-center gap-2">
                    {stepRun.workflow_step.name}
                    <span className="text-xs font-normal text-secondary badge bg-black/20">
                      {stepRun.workflow_step.step_type}
                    </span>
                  </h3>
                  <RunStatusBadge status={stepRun.status} pulse={stepRun.status === 'running'} />
                </div>
                
                <div className="text-xs text-secondary mb-3 flex gap-4">
                  {stepRun.started_at && <span>Started: {new Date(stepRun.started_at).toLocaleTimeString()}</span>}
                  {stepRun.completed_at && <span>Took: {Math.round((new Date(stepRun.completed_at).getTime() - new Date(stepRun.started_at).getTime()) / 1000)}s</span>}
                </div>

                {stepRun.status === 'running' && (
                  <div className="text-info text-sm flex items-center gap-2 mt-2">
                    <span className="w-4 h-4 rounded-full border-2 border-info border-t-transparent animate-spin inline-block"></span>
                    Executing...
                  </div>
                )}
                
                {stepRun.status === 'paused' && stepRun.workflow_step.step_type === 'approval_gate' && (
                  <div className="bg-warning/10 border border-warning/30 p-4 rounded-lg mt-2">
                    <p className="text-warning mb-3 text-sm">
                      {stepRun.workflow_step.config.message || 'Approval required to continue.'}
                    </p>
                    <button 
                      className="btn bg-warning text-black hover:bg-yellow-400 border-none"
                      onClick={() => handleApprove(stepRun.id)}
                      disabled={approveLoading}
                    >
                      {approveLoading ? 'Approving...' : 'Approve & Continue'}
                    </button>
                    {userRole !== 'owner' && stepRun.workflow_step.config.required_role === 'owner' && (
                      <p className="text-xs mt-2 text-secondary">Note: Only owners can approve this step.</p>
                    )}
                  </div>
                )}
                
                {stepRun.output && (
                  <div className="mt-3">
                    <div className="text-xs text-secondary mb-1">Output</div>
                    <div className="bg-black/30 p-3 rounded-lg text-sm font-mono overflow-x-auto max-h-48 overflow-y-auto">
                      <pre>{JSON.stringify(stepRun.output, null, 2)}</pre>
                    </div>
                  </div>
                )}
                
                {stepRun.error && (
                  <div className="mt-3">
                    <div className="text-xs text-error mb-1">Error (Attempt {stepRun.attempt_count})</div>
                    <div className="bg-error/10 border border-error/30 text-error p-3 rounded-lg text-sm font-mono">
                      {stepRun.error}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
          
          {stepRuns.length === 0 && (
            <div className="text-secondary p-4">Waiting for execution to start...</div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
