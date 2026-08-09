'use client';

export function StepConfigForm({ type, config, onChange }: { type: string, config: any, onChange: (newConfig: any) => void }) {
  
  const updateConfig = (key: string, value: any) => {
    onChange({ ...config, [key]: value });
  };

  if (type === 'llm_call') {
    return (
      <div className="flex flex-col gap-4 mt-4">
        <div className="form-group mb-0">
          <label className="form-label">System Prompt</label>
          <textarea 
            className="form-textarea" 
            value={config.system_prompt || ''} 
            onChange={e => updateConfig('system_prompt', e.target.value)}
            placeholder="You are a helpful assistant..."
          />
        </div>
        <div className="form-group mb-0">
          <label className="form-label">User Prompt Template</label>
          <textarea 
            className="form-textarea" 
            value={config.user_prompt || ''} 
            onChange={e => updateConfig('user_prompt', e.target.value)}
            placeholder="Summarize the following: {{input.text}}"
          />
        </div>
      </div>
    );
  }

  if (type === 'http_request') {
    return (
      <div className="flex flex-col gap-4 mt-4">
        <div className="form-group mb-0">
          <label className="form-label">URL</label>
          <input 
            type="text"
            className="form-input" 
            value={config.url || ''} 
            onChange={e => updateConfig('url', e.target.value)}
            placeholder="https://api.example.com/data"
          />
        </div>
        <div className="form-group mb-0">
          <label className="form-label">Method</label>
          <select className="form-select" value={config.method || 'GET'} onChange={e => updateConfig('method', e.target.value)}>
            <option value="GET">GET</option>
            <option value="POST">POST</option>
            <option value="PUT">PUT</option>
            <option value="DELETE">DELETE</option>
          </select>
        </div>
        <div className="form-group mb-0">
          <label className="form-label">Headers (JSON)</label>
          <textarea 
            className="form-textarea" 
            value={typeof config.headers === 'object' ? JSON.stringify(config.headers, null, 2) : config.headers || '{}'} 
            onChange={e => {
              try { updateConfig('headers', JSON.parse(e.target.value)); } catch(e) { /* ignore invalid json while typing */ }
            }}
          />
        </div>
      </div>
    );
  }

  if (type === 'approval_gate') {
    return (
      <div className="flex flex-col gap-4 mt-4">
        <div className="form-group mb-0">
          <label className="form-label">Required Role</label>
          <select className="form-select" value={config.required_role || 'owner'} onChange={e => updateConfig('required_role', e.target.value)}>
            <option value="owner">Owner</option>
            <option value="editor">Editor</option>
            <option value="viewer">Viewer</option>
          </select>
        </div>
        <div className="form-group mb-0">
          <label className="form-label">Message</label>
          <input 
            type="text"
            className="form-input" 
            value={config.message || ''} 
            onChange={e => updateConfig('message', e.target.value)}
            placeholder="Please approve this deployment."
          />
        </div>
      </div>
    );
  }

  return (
    <div className="form-group mt-4">
      <label className="form-label">Raw JSON Config</label>
      <textarea 
        className="form-textarea" 
        value={typeof config === 'object' ? JSON.stringify(config, null, 2) : config} 
        onChange={e => {
          try { onChange(JSON.parse(e.target.value)); } catch(e) {}
        }}
      />
    </div>
  );
}
