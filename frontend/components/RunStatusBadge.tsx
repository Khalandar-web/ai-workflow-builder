'use client';

export function RunStatusBadge({ status, pulse = false }: { status: string, pulse?: boolean }) {
  const normalizedStatus = status.toLowerCase();
  
  let baseClass = 'status';
  let icon = '•';
  
  switch(normalizedStatus) {
    case 'pending':
      baseClass += ' status-pending';
      icon = '⏳';
      break;
    case 'running':
    case 'executing':
      baseClass += ' status-running';
      icon = '🔄';
      pulse = true;
      break;
    case 'completed':
    case 'success':
      baseClass += ' status-completed';
      icon = '✅';
      break;
    case 'failed':
    case 'error':
      baseClass += ' status-failed';
      icon = '❌';
      break;
    case 'paused':
    case 'awaiting_approval':
      baseClass += ' status-paused';
      icon = '⏸️';
      break;
    case 'skipped':
      baseClass += ' status-skipped';
      icon = '⏭️';
      break;
    default:
      baseClass += ' status-pending';
      icon = '•';
  }

  return (
    <span className={baseClass}>
      <span>{icon}</span>
      <span style={{ textTransform: 'capitalize' }}>{status.replace('_', ' ')}</span>
    </span>
  );
}
