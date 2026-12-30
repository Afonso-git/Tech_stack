import { FileText, History, LayoutDashboard, LogOut, Upload } from 'lucide-react'

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'analysis', label: 'Analysis', icon: Upload },
  { id: 'history', label: 'History', icon: History },
]

export default function Sidebar({ user, activeNav, onNavigate, onLogout }) {
  return (
    <aside className="flex flex-col gap-5 rounded-3xl lg:gap-8 bg-slate-950 p-6 text-white shadow-2xl shadow-slate-900/10">
      <div className="space-y-2">
        <div className="flex h-14 w-14 items-center justify-center rounded-3xl bg-white/10">
          <FileText className="h-6 w-6 text-white" />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-slate-400">Security</p>
          <h1 className="text-2xl font-semibold tracking-tight text-white">AI Log Analyzer</h1>
        </div>
      </div>

      <nav className="grid grid-cols-3 gap-2 lg:block lg:space-y-4">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => onNavigate(id)}
            className={`flex w-full flex-col items-center gap-1 rounded-3xl px-2 py-3 lg:flex-row lg:gap-3 lg:px-4 lg:py-4 text-sm font-medium transition ${
              activeNav === id
                ? 'bg-[#0096FF] text-white shadow-[0_20px_50px_rgba(0,150,255,0.2)]'
                : 'text-slate-300 hover:bg-slate-800/90 hover:text-white'
            }`}
          >
            <Icon className="h-5 w-5" />
            {label}
          </button>
        ))}
      </nav>

      <div className="mt-auto flex items-center justify-between gap-3 rounded-3xl bg-slate-900/70 p-4">
        <div className="min-w-0">
          <p className="text-xs text-slate-400">Signed in as</p>
          <p className="truncate text-sm font-semibold text-white">{user.username}</p>
        </div>
        {onLogout && (
          <button
            onClick={onLogout}
            title="Sign out"
            aria-label="Sign out"
            className="rounded-full p-2 text-slate-300 transition hover:bg-slate-800 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="hidden rounded-3xl bg-slate-900/70 p-4 shadow-inner lg:block shadow-slate-950/20">
        <p className="text-sm font-semibold text-slate-200">Secure and intelligent</p>
        <p className="mt-3 text-sm leading-6 text-slate-400">Upload server logs, let a local AI model flag attacks, and keep every report in one place.</p>
      </div>
    </aside>
  )
}
