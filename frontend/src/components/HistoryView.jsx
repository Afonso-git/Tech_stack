import HistoryItem from './HistoryItem'

export default function HistoryView({ history, onRefresh, onView, onDownload, onDelete }) {
  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-500">History</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-900">Recent scans</h2>
        </div>
        <button
          onClick={onRefresh}
          className="inline-flex items-center justify-center rounded-2xl bg-[#0096FF] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#008ae6]"
        >
          Refresh
        </button>
      </div>

      <div className="grid gap-6">
        {history.length > 0 ? (
          history.map((item) => (
            <HistoryItem key={item.id} item={item} onView={onView} onDownload={onDownload} onDelete={onDelete} />
          ))
        ) : (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-10 text-center text-sm text-slate-500">No analysis history yet. Upload a log file to get started.</div>
        )}
      </div>
    </section>
  )
}
