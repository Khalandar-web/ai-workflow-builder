'use client';

export function QuotaIndicator({ used, limit }: { used: number; limit: number }) {
  const percentage = Math.min((used / limit) * 100, 100);
  let colorClass = 'quota-green';
  
  if (percentage >= 80) {
    colorClass = 'quota-red';
  } else if (percentage >= 50) {
    colorClass = 'quota-yellow';
  }

  return (
    <div className="quota-container glass-card" style={{ padding: '1rem' }}>
      <div className="flex justify-between items-center mb-1">
        <span className="text-sm text-secondary font-medium">Monthly Quota</span>
        <span className="text-sm font-semibold">{used} / {limit}</span>
      </div>
      <div className="quota-bar-bg">
        <div 
          className={`quota-bar-fill ${colorClass}`} 
          style={{ width: `${percentage}%` }}
        ></div>
      </div>
    </div>
  );
}
