const TONES = { error: 'bg-red-600', success: 'bg-emerald-600', info: 'bg-slate-900' }

export default function Toast({ toast }) {
  if (!toast) return null
  return (
    <div
      role="status"
      className={`fixed inset-x-4 bottom-6 z-50 rounded-2xl px-5 py-4 text-white shadow-xl shadow-slate-900/20 sm:left-auto sm:right-6 sm:w-full sm:max-w-sm ${TONES[toast.tone]}`}
    >
      <p className="text-sm font-semibold leading-relaxed">{toast.message}</p>
    </div>
  )
}
