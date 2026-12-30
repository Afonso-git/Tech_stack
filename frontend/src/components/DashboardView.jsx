export default function DashboardView({ history, apiStatus }) {
  const highRiskCount = history.filter((item) => ['HIGH', 'CRITICAL'].includes(item.analysis.severity)).length

  return (
    <section className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
      <div className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200/60">
        <p className="text-sm font-semibold text-slate-500">Total Scans</p>
        <h2 className="mt-3 text-3xl font-bold text-slate-900">{history.length}</h2>
      </div>
      <div className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200/60">
        <p className="text-sm font-semibold text-slate-500">Last Severity</p>
        <h2 className="mt-3 text-3xl font-bold text-slate-900">{history[0]?.analysis.severity || '—'}</h2>
      </div>
      <div className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200/60">
        <p className="text-sm font-semibold text-slate-500">High / Critical</p>
        <h2 className="mt-3 text-3xl font-bold text-slate-900">{highRiskCount}</h2>
      </div>
      <div className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200/60">
        <p className="text-sm font-semibold text-slate-500">API</p>
        <h2 className="mt-3 text-3xl font-bold text-slate-900">
          {apiStatus.online === null ? '…' : apiStatus.online ? 'Online' : 'Offline'}
        </h2>
        {apiStatus.model && <p className="mt-1 text-xs text-slate-500">Model: {apiStatus.model}</p>}
      </div>
    </section>
  )
}
