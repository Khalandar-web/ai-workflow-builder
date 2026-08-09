'use client';

import { useState } from 'react';
import { useMutation } from '@apollo/client';
import { CREATE_WORKFLOW } from '@/lib/graphql/mutations';
import { useOrg } from '@/lib/org-context';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/app/dashboard/layout';

export default function NewWorkflowPage() {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const { selectedOrg } = useOrg();
  const router = useRouter();
  
  const [createWorkflow, { loading, error }] = useMutation(CREATE_WORKFLOW);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrg) return;
    
    try {
      const { data } = await createWorkflow({
        variables: {
          org_id: selectedOrg.id,
          name,
          description
        }
      });
      
      if (data?.insert_workflows_one?.id) {
        router.push(`/workflows/${data.insert_workflows_one.id}`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto animate-slide-up">
        <h1 className="mb-6">Create New Workflow</h1>
        
        <div className="glass-card">
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div className="form-group mb-0">
              <label className="form-label">Workflow Name</label>
              <input 
                type="text" 
                className="form-input text-lg" 
                value={name} 
                onChange={e => setName(e.target.value)} 
                placeholder="e.g. Content Generation Pipeline"
                required 
                autoFocus
              />
            </div>
            
            <div className="form-group mb-0">
              <label className="form-label">Description</label>
              <textarea 
                className="form-textarea" 
                value={description} 
                onChange={e => setDescription(e.target.value)} 
                placeholder="What does this workflow do?"
              />
            </div>
            
            {error && (
              <div className="text-error text-sm p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                {error.message}
              </div>
            )}
            
            <div className="flex justify-end gap-3 mt-4">
              <button type="button" className="btn btn-ghost" onClick={() => router.back()}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={loading || !name.trim()}>
                {loading ? 'Creating...' : 'Create Workflow'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}
