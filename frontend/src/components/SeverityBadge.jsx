const COLORS = {
  CRITICAL: 'bg-red-50 text-red-700',
  HIGH: 'bg-orange-50 text-orange-700',
  MEDIUM: 'bg-amber-50 text-amber-700',
  LOW: 'bg-emerald-50 text-emerald-700',
}

export default function SeverityBadge({ severity, className = '' }) {
  return (
    <span className={`rounded-full font-semibold ${COLORS[severity] ?? 'bg-slate-100 text-slate-700'} ${className}`}>
      {severity}
    </span>
  )
}
