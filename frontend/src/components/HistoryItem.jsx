import { useState } from 'react'
import { Download, Eye, Trash2 } from 'lucide-react'
import SeverityBadge from './SeverityBadge'

const iconButton = 'rounded-full border border-slate-200 bg-white p-2 transition'

export default function HistoryItem({ item, onView, onDownload, onDelete }) {
  const [confirming, setConfirming] = useState(false)

  return (
    <article aria-label={item.filename} className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200/60">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="break-all text-sm font-semibold text-slate-900">{item.filename}</p>
          <p className="mt-1 text-xs text-slate-500">
            {new Date(item.created_at).toLocaleString()} · {item.analysis.detected_vulnerability}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <SeverityBadge severity={item.analysis.severity} className="px-3 py-1 text-xs" />
          {confirming ? (
            <div className="flex items-center gap-2">
              <button
                onClick={() => onDelete(item.id)}
                className="rounded-full bg-red-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-red-700"
              >
                Delete report
              </button>
              <button
                onClick={() => setConfirming(false)}
                className="rounded-full border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Cancel
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <button onClick={() => onView(item.id)} title="View report" aria-label="View report" className={`${iconButton} text-[#0096FF] hover:bg-slate-50`}>
                <Eye className="h-4 w-4" />
              </button>
              <button onClick={() => onDownload(item.id)} title="Download report" aria-label="Download report" className={`${iconButton} text-[#0096FF] hover:bg-slate-50`}>
                <Download className="h-4 w-4" />
              </button>
              <button onClick={() => setConfirming(true)} title="Delete scan" aria-label="Delete scan" className={`${iconButton} text-red-600 hover:bg-red-50`}>
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  )
}
