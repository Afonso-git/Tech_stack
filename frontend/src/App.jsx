import { useEffect, useState } from 'react'
import {
  Upload,
  FileText,
  History,
  LayoutDashboard,
  Download,
  Eye,
  Trash2,
  LogOut,
} from 'lucide-react'

import { apiRequest } from './api'

function App({ user, onLogout }) {
  const [files, setFiles] = useState([])
  const [uploading, setUploading] = useState(false)
  const [dragActive, setDragActive] = useState(false)
  const [analysisResult, setAnalysisResult] = useState(null)
  const [history, setHistory] = useState([])
  const [activeNav, setActiveNav] = useState('analysis')
  const [toast, setToast] = useState(null)
  const [apiStatus, setApiStatus] = useState({ online: null, model: null })

  const showToast = (message, tone = 'info') => {
    setToast({ message, tone })
    window.setTimeout(() => setToast(null), 4200)
  }

  const loadHistory = async () => {
    try {
      setHistory(await apiRequest('/scans'))
    } catch (error) {
      showToast(`Could not load history: ${error.message}`, 'error')
    }
  }

  useEffect(() => {
    apiRequest('/')
      .then((data) => setApiStatus({ online: true, model: data.model }))
      .catch(() => setApiStatus({ online: false, model: null }))
    loadHistory()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleDrag = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    const draggedFiles = e.dataTransfer.files
    if (!draggedFiles || draggedFiles.length === 0) return
    setFiles([draggedFiles[0]])
    setAnalysisResult(null)
    showToast(`${draggedFiles[0].name} ready for analysis`, 'success')
  }

  const handleScan = async (fileList) => {
    if (!fileList || fileList.length === 0) return

    const file = fileList[0]
    setUploading(true)

    const formData = new FormData()
    formData.append('file', file)

    try {
      const data = await apiRequest('/scan', { method: 'POST', body: formData })
      setAnalysisResult(data)
      showToast('Analysis completed and saved to history.', 'success')
      loadHistory()
    } catch (error) {
      showToast(`Scan failed: ${error.message}`, 'error')
    } finally {
      setUploading(false)
    }
  }

  const viewScan = async (scanId) => {
    try {
      const scan = await apiRequest(`/scans/${scanId}`)
      setAnalysisResult({ scan_id: scan.id, filename: scan.filename, analysis: scan.analysis })
      setFiles([])
      setActiveNav('analysis')
    } catch (error) {
      showToast(`Could not open scan: ${error.message}`, 'error')
    }
  }

  const downloadScan = async (scanId) => {
    try {
      const scan = await apiRequest(`/scans/${scanId}`)
      const blob = new Blob([JSON.stringify(scan, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `scan-${scan.id}-report.json`
      link.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      showToast(`Could not download report: ${error.message}`, 'error')
    }
  }

  const deleteScan = async (scanId) => {
    try {
      await apiRequest(`/scans/${scanId}`, { method: 'DELETE' })
      setHistory((prev) => prev.filter((item) => item.id !== scanId))
      if (analysisResult?.scan_id === scanId) setAnalysisResult(null)
      showToast('Scan deleted.', 'success')
    } catch (error) {
      showToast(`Could not delete scan: ${error.message}`, 'error')
    }
  }

  const highRiskCount = history.filter((item) => ['HIGH', 'CRITICAL'].includes(item.analysis.severity)).length

  const handleClick = () => {
    document.getElementById('file-input').click()
  }

  const handleFileInput = (e) => {
    const selected = e.target.files
    if (!selected || selected.length === 0) return
    setFiles([selected[0]])
    setAnalysisResult(null)
  }

  const runScan = async () => {
    if (!files.length) {
      showToast('Select a file before running the scan.')
      return
    }
    await handleScan(files)
  }

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'CRITICAL':
        return 'bg-red-50 text-red-700'
      case 'HIGH':
        return 'bg-orange-50 text-orange-700'
      case 'MEDIUM':
        return 'bg-amber-50 text-amber-700'
      case 'LOW':
        return 'bg-emerald-50 text-emerald-700'
      default:
        return 'bg-slate-100 text-slate-700'
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10 text-slate-800">
      {toast && (
        <div
          role="status"
          className={`fixed right-6 top-6 z-50 w-full max-w-sm rounded-2xl px-5 py-4 text-white shadow-xl shadow-slate-900/20 ${
            toast.tone === 'error' ? 'bg-red-600' : toast.tone === 'success' ? 'bg-emerald-600' : 'bg-slate-900'
          }`}
        >
          <p className="text-sm font-semibold leading-relaxed">{toast.message}</p>
        </div>
      )}

      <div className="mx-auto max-w-7xl px-4">
        <div className="overflow-hidden rounded-[40px] bg-white/90 shadow-2xl shadow-slate-900/10 ring-1 ring-slate-200/40">
          <div className="grid gap-8 lg:grid-cols-[280px_1fr] p-6 lg:p-8">
            <aside className="flex flex-col gap-8 rounded-3xl bg-slate-950 p-6 text-white shadow-2xl shadow-slate-900/10">
              <div className="space-y-2">
                <div className="flex h-14 w-14 items-center justify-center rounded-3xl bg-white/10">
                  <FileText className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.35em] text-slate-400">AI Platform</p>
                  <h1 className="text-2xl font-semibold tracking-tight text-white">TECH STACK</h1>
                </div>
              </div>

              <nav className="space-y-4">
                {[
                  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
                  { id: 'analysis', label: 'Analysis', icon: Upload },
                  { id: 'history', label: 'History', icon: History },
                ].map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => setActiveNav(id)}
                    className={`flex w-full items-center gap-3 rounded-3xl px-4 py-4 text-sm font-medium transition ${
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
                <button
                  onClick={onLogout}
                  title="Sign out"
                  aria-label="Sign out"
                  className="rounded-full p-2 text-slate-300 transition hover:bg-slate-800 hover:text-white"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>

              <div className="rounded-3xl bg-slate-900/70 p-4 shadow-inner shadow-slate-950/20">
                <p className="text-sm font-semibold text-slate-200">Secure and intelligent</p>
                <p className="mt-3 text-sm leading-6 text-slate-400">Upload server logs, let a local AI model flag attacks, and keep every report in one place.</p>
              </div>
            </aside>

            <main className="space-y-8">
              {activeNav === 'dashboard' && (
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
              )}

              {activeNav === 'analysis' && (
                <div className="grid gap-8 xl:grid-cols-[1.05fr_1.1fr]">
                  <section className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200/60">
                    <div className="mb-6 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-slate-500">Upload Log</p>
                        <h2 className="mt-2 text-2xl font-semibold text-slate-900">Analysis input</h2>
                      </div>
                      <div className="rounded-full bg-[#0096FF]/10 p-3 text-[#0096FF]">
                        <Upload className="h-5 w-5" />
                      </div>
                    </div>

                    <div
                      onDragEnter={handleDrag}
                      onDragLeave={handleDrag}
                      onDragOver={handleDrag}
                      onDrop={handleDrop}
                      onClick={handleClick}
                      className={`group relative rounded-3xl border-2 p-8 text-center transition ${
                        dragActive
                          ? 'border-[#0096FF] bg-[#E6F4FF]'
                          : 'border-slate-200 bg-slate-50 hover:border-[#0096FF]/70 hover:bg-white'
                      }`}
                    >
                      <input id="file-input" type="file" onChange={handleFileInput} accept=".log,.txt,.csv,.json" className="hidden" />
                      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[28px] bg-[#0096FF]/10 text-[#0096FF] transition group-hover:scale-105">
                        <Upload className="h-7 w-7" />
                      </div>
                      <p className="mt-5 text-base font-semibold text-slate-900">Select a file or drag it here</p>
                      <p className="mt-2 text-sm text-slate-500">LOG, TXT, CSV, JSON • max 10 MB</p>
                    </div>

                    <div className="mt-6 rounded-3xl bg-slate-50 p-5 shadow-sm ring-1 ring-slate-200/60">
                      {files.length > 0 ? (
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <p className="text-sm font-medium text-slate-700">Selected file</p>
                            <p className="mt-2 text-base font-semibold text-slate-900">{files[0].name}</p>
                            <p className="text-xs text-slate-500">{(files[0].size / 1024).toFixed(2)} KB</p>
                          </div>
                          <div className="flex flex-col gap-3 sm:flex-row">
                            <button
                              onClick={runScan}
                              className="inline-flex items-center justify-center rounded-2xl bg-[#0096FF] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#008ae6] disabled:cursor-not-allowed disabled:bg-slate-300"
                              disabled={uploading}
                            >
                              {uploading ? 'Scanning…' : 'Run Scan'}
                            </button>
                            <button
                              onClick={() => {
                                setFiles([])
                                setAnalysisResult(null)
                              }}
                              className="inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-sm text-slate-500">No file selected yet. Use the drop zone above and then press Run Scan.</p>
                      )}
                    </div>
                  </section>

                  <section className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200/60">
                    <div className="mb-6 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-slate-500">Report</p>
                        <h2 className="mt-2 text-2xl font-semibold text-slate-900">Analysis results</h2>
                      </div>
                      <div className="rounded-full bg-[#0096FF]/10 p-3 text-[#0096FF]">
                        <FileText className="h-5 w-5" />
                      </div>
                    </div>

                    {analysisResult ? (
                      <div className="space-y-5">
                        <div className="rounded-3xl bg-slate-50 p-5 shadow-sm ring-1 ring-slate-200/50">
                          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">Basic information</p>
                          <div className="mt-4 grid gap-4 sm:grid-cols-2">
                            <div>
                              <p className="text-sm font-medium text-slate-600">File Name</p>
                              <p className="mt-2 rounded-2xl bg-white px-4 py-3 text-sm text-slate-900 shadow-sm">{analysisResult.filename}</p>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-slate-600">Detected Vulnerability</p>
                              <p className="mt-2 rounded-2xl bg-white px-4 py-3 text-sm text-slate-900 shadow-sm">{analysisResult.analysis.detected_vulnerability}</p>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-slate-600">Severity</p>
                              <p className={`mt-2 inline-flex rounded-full px-3 py-2 text-sm font-semibold ${getSeverityColor(analysisResult.analysis.severity)}`}>
                                {analysisResult.analysis.severity}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="rounded-3xl bg-slate-50 p-5 shadow-sm ring-1 ring-slate-200/50">
                          <p className="text-sm font-medium text-slate-600">AI Report Summary</p>
                          <p className="mt-3 rounded-2xl bg-white p-4 text-sm leading-6 text-slate-700 shadow-sm">{analysisResult.analysis.description}</p>
                        </div>

                        <div className="rounded-3xl bg-slate-50 p-5 shadow-sm ring-1 ring-slate-200/50">
                          <p className="text-sm font-medium text-slate-600">Remediation Steps</p>
                          <p className="mt-3 whitespace-pre-line rounded-2xl bg-white p-4 text-sm leading-6 text-slate-700 shadow-sm">{analysisResult.analysis.remediation_steps || 'No remediation required'}</p>
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
                        <FileText className="mx-auto h-10 w-10 text-slate-300" />
                        <p className="mt-3">Your report will appear here after you run the scan.</p>
                      </div>
                    )}
                  </section>
                </div>
              )}

              {activeNav === 'history' && (
                <section className="space-y-6">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-500">History</p>
                      <h2 className="mt-2 text-2xl font-semibold text-slate-900">Recent scans</h2>
                    </div>
                    <button
                      onClick={loadHistory}
                      className="inline-flex items-center justify-center rounded-2xl bg-[#0096FF] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#008ae6]"
                    >
                      Refresh
                    </button>
                  </div>

                  <div className="grid gap-6">
                    {history.length > 0 ? (
                      history.map((item) => (
                        <div key={item.id} className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200/60">
                          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                              <p className="text-sm font-semibold text-slate-900">{item.filename}</p>
                              <p className="mt-1 text-xs text-slate-500">
                                {new Date(item.created_at).toLocaleString()} · {item.analysis.detected_vulnerability}
                              </p>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getSeverityColor(item.analysis.severity)}`}>
                                {item.analysis.severity}
                              </span>
                              <div className="flex gap-2">
                                <button onClick={() => viewScan(item.id)} title="View report" aria-label="View report" className="rounded-full border border-slate-200 bg-white p-2 text-[#0096FF] transition hover:bg-slate-50"><Eye className="h-4 w-4" /></button>
                                <button onClick={() => downloadScan(item.id)} title="Download report" aria-label="Download report" className="rounded-full border border-slate-200 bg-white p-2 text-[#0096FF] transition hover:bg-slate-50"><Download className="h-4 w-4" /></button>
                                <button onClick={() => deleteScan(item.id)} title="Delete scan" aria-label="Delete scan" className="rounded-full border border-slate-200 bg-white p-2 text-red-600 transition hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-10 text-center text-sm text-slate-500">No analysis history yet. Upload a log file to get started.</div>
                    )}
                  </div>
                </section>
              )}
            </main>
          </div>
        </div>
      </div>
    </div>
  )
}

export default App