'use client';

export function StepCard({ 
  step, 
  onEdit, 
  onDelete, 
  onMoveUp, 
  onMoveDown,
  isFirst,
  isLast,
  isEditor = true
}: any) {
  
  const getIcon = (type: string) => {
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

  return (
    <div className="glass-card step-card">
      <div className="flex justify-between items-center mb-3">
        <div className="flex items-center gap-3">
          <div className="text-2xl">{getIcon(step.step_type)}</div>
          <div>
            <h4 className="m-0 text-lg">{step.name}</h4>
            <span className="text-xs text-secondary badge bg-black/20 mt-1">{step.step_type}</span>
          </div>
        </div>
        
        {isEditor && (
          <div className="flex gap-2">
            <div className="flex flex-col gap-1">
              <button className="btn-ghost p-1 h-auto" onClick={onMoveUp} disabled={isFirst} title="Move Up">↑</button>
              <button className="btn-ghost p-1 h-auto" onClick={onMoveDown} disabled={isLast} title="Move Down">↓</button>
            </div>
            <button className="btn btn-secondary p-2" onClick={onEdit} title="Edit">✏️</button>
            <button className="btn btn-danger p-2" onClick={onDelete} title="Delete">🗑️</button>
          </div>
        )}
      </div>
      
      <div className="bg-black/20 p-3 rounded-lg text-sm text-secondary font-mono overflow-hidden whitespace-nowrap text-ellipsis">
        {JSON.stringify(step.config)}
      </div>
    </div>
  );
}
