import { useEffect, useRef, useState } from 'react'
import { apiRequest } from './api'
import DashboardView from './components/DashboardView'
import HistoryView from './components/HistoryView'
import ReportPanel from './components/ReportPanel'
import Sidebar from './components/Sidebar'
import Toast from './components/Toast'
import UploadPanel from './components/UploadPanel'
import DemoBanner from './demo/DemoBanner'

function saveAsJson(data, filename) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

/** `demo` is null in the real app; in the online demo it holds the sample logs and what was recorded. */
export default function App({ user, onLogout, demo = null }) {
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [analysisResult, setAnalysisResult] = useState(null)
  const [history, setHistory] = useState([])
  const [activeNav, setActiveNav] = useState('analysis')
  const [toast, setToast] = useState(null)
  const [apiStatus, setApiStatus] = useState({ online: null, model: null })
  const toastTimer = useRef(null)

  const showToast = (message, tone = 'info') => {
    window.clearTimeout(toastTimer.current)
    setToast({ message, tone })
    toastTimer.current = window.setTimeout(() => setToast(null), 4200)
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
    return () => window.clearTimeout(toastTimer.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const selectFile = (selected) => {
    setFile(selected)
    setAnalysisResult(null)
  }

  const runScan = async () => {
    setUploading(true)
    const formData = new FormData()
    formData.append('file', file)
    try {
      setAnalysisResult(await apiRequest('/scan', { method: 'POST', body: formData }))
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
      setFile(null)
      setActiveNav('analysis')
    } catch (error) {
      showToast(`Could not open scan: ${error.message}`, 'error')
    }
  }

  const downloadScan = async (scanId) => {
    try {
      saveAsJson(await apiRequest(`/scans/${scanId}`), `scan-${scanId}-report.json`)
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

  return (
    <div className="min-h-screen bg-slate-50 py-4 text-slate-800 sm:py-10">
      <Toast toast={toast} />
      <div className="mx-auto max-w-7xl px-3 sm:px-4">
        {demo && <DemoBanner model={demo.model} recordedAt={demo.recorded_at} />}
        <div className="overflow-hidden rounded-[32px] bg-white/90 shadow-2xl shadow-slate-900/10 ring-1 ring-slate-200/40 sm:rounded-[40px]">
          <div className="grid grid-cols-1 gap-6 p-3 sm:p-6 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-8 lg:p-8">
            <Sidebar user={user} activeNav={activeNav} onNavigate={setActiveNav} onLogout={demo ? null : onLogout} />
            <main className="min-w-0 space-y-8">
              {activeNav === 'dashboard' && <DashboardView history={history} apiStatus={apiStatus} />}
              {activeNav === 'analysis' && (
                <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1.1fr)]">
                  <UploadPanel
                    file={file}
                    uploading={uploading}
                    samples={demo?.samples}
                    onSelect={selectFile}
                    onScan={runScan}
                  />
                  <ReportPanel result={analysisResult} recordedModel={demo?.model} />
                </div>
              )}
              {activeNav === 'history' && (
                <HistoryView
                  history={history}
                  onRefresh={loadHistory}
                  onView={viewScan}
                  onDownload={downloadScan}
                  onDelete={deleteScan}
                />
              )}
            </main>
          </div>
        </div>
      </div>
    </div>
  )
}
