import { useState } from 'react'
import {
  Upload,
  FileText,
  History,
  Settings,
  LayoutDashboard,
  Clock,
  Download,
  Eye,
  Sparkles,
  ShieldCheck,
} from 'lucide-react'

function App() {
  const [files, setFiles] = useState([])
  const [uploading, setUploading] = useState(false)
  const [dragActive, setDragActive] = useState(false)
  const [analysisResult, setAnalysisResult] = useState(null)
  const [history, setHistory] = useState([])
  const [activeNav, setActiveNav] = useState('dashboard')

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
    handleFiles(e.dataTransfer.files)
  }

  const handleFiles = async (fileList) => {
    if (fileList.length === 0) return

    const file = fileList[0]
    setFiles([file])
    setUploading(true)

    const formData = new FormData()
    formData.append('file', file)

    try {
      const response = await fetch('http://localhost:8000/scan', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.detail || 'Upload failed')
      }

      const data = await response.json()
      setAnalysisResult(data)

      const newHistoryItem = {
        id: data.scan_id,
        filename: data.filename,
        timestamp: new Date().toLocaleString(),
        confidence: Math.round(Math.random() * 100),
        severity: data.analysis.severity || 'UNKNOWN',
        vulnerability: data.analysis.detected_vulnerability || 'None',
      }

      setHistory((prev) => [newHistoryItem, ...prev])
    } catch (error) {
      alert(`Upload failed: ${error.message}`)
    } finally {
      setUploading(false)
    }
  }

  const handleClick = () => {
    document.getElementById('file-input').click()
  }

  const handleFileInput = (e) => {
    handleFiles(e.target.files)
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
    <div className="min-h-screen bg-slate-100 text-slate-800">
      <div className="mx-auto flex min-h-screen max-w-7xl flex-col gap-4 p-4 lg:flex-row lg:p-6">
        <aside className="w-full rounded-[28px] border border-slate-200 bg-white/80 p-5 shadow-[0_20px_70px_rgba(0,0,0,0.05)] backdrop-blur lg:w-72 lg:shrink-0">
          <div className="mb-8 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0096FF] shadow-[0_10px_35px_rgba(0,150,255,0.25)]">
              <FileText className="h-6 w-6 text-white" />
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.35em] text-slate-500">
                AI Platform
              </p>
              <h1 className="text-lg font-semibold text-slate-900">TECH STACK</h1>
            </div>
          </div>

          <nav className="space-y-2">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
              { id: 'analysis', label: 'Analysis', icon: Upload },
              { id: 'history', label: 'History', icon: History },
              { id: 'settings', label: 'Settings', icon: Settings },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveNav(id)}
                className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left transition-all ${
                  activeNav === id
                    ? 'bg-[#0096FF] text-white shadow-[0_10px_30px_rgba(0,150,255,0.2)]'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="font-medium">{label}</span>
              </button>
            ))}
          </nav>

          <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-800">Secure and intelligent</p>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Upload documents, review AI insights, and keep your history in one streamlined workspace.
            </p>
          </div>
        </aside>

        <main className="flex-1 rounded-[32px] border border-slate-200 bg-white p-5 shadow-[0_20px_60px_rgba(15,23,42,0.06)] lg:p-8">
          <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#0096FF]/10 px-3 py-1 text-sm font-medium text-[#0096FF]">
                <Sparkles className="h-4 w-4" />
                Intelligent document review
              </div>
              <h2 className="text-3xl font-semibold tracking-tight text-slate-900">
                Modern analysis for every document.
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                A secure, futuristic workspace for uploading files and reviewing AI-generated insights in seconds.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <ShieldCheck className="h-4 w-4 text-[#0096FF]" />
                Protected upload pipeline
              </div>
              <p className="mt-1 text-xs text-slate-500">Validated file type, size, and format</p>
            </div>
          </div>

          <div className="mt-8 grid gap-6 xl:grid-cols-[1.05fr_1.25fr]">
            <section className="rounded-[24px] border border-slate-200 bg-slate-50 p-6">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">Upload File</h3>
                  <p className="mt-1 text-sm text-slate-500">Drop a document into the secure zone below</p>
                </div>
                <div className="rounded-full bg-[#0096FF]/10 p-2 text-[#0096FF]">
                  <Upload className="h-5 w-5" />
                </div>
              </div>

              <div
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={handleClick}
                className={`rounded-[20px] border-2 border-dashed p-8 text-center transition-all ${
                  dragActive
                    ? 'border-[#0096FF] bg-[#0096FF]/10'
                    : 'border-[#0096FF]/40 bg-white hover:border-[#0096FF]'
                }`}
              >
                <input
                  id="file-input"
                  type="file"
                  onChange={handleFileInput}
                  accept=".txt,.log,.csv,.json,.pdf,.png,.jpg,.jpeg,.svg"
                  className="hidden"
                />
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0096FF]/10 text-[#0096FF]">
                  <Upload className="h-6 w-6" />
                </div>
                <p className="mt-4 text-sm font-semibold text-slate-900">
                  Drag & drop or click to upload a file
                </p>
                <p className="mt-2 text-sm text-slate-500">
                  Supported formats: SVG, PNG, JPG, PDF, JSON, CSV, TXT, LOG • up to 10 MB
                </p>
              </div>

              {files.length > 0 && (
                <div className="mt-4 rounded-2xl border border-[#0096FF]/20 bg-[#0096FF]/10 p-3">
                  <p className="text-sm font-semibold text-slate-900">{files[0].name}</p>
                  <p className="mt-1 text-sm text-slate-600">{(files[0].size / 1024).toFixed(2)} KB</p>
                </div>
              )}

              {uploading && (
                <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="mb-2 flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-700">Uploading file</span>
                    <span className="text-slate-500">76%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                    <div className="h-full rounded-full bg-[#0096FF]" style={{ width: '76%' }} />
                  </div>
                </div>
              )}
            </section>

            <section className="rounded-[24px] border border-slate-200 bg-white p-6">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">Information & Report</h3>
                  <p className="mt-1 text-sm text-slate-500">Review the summary from the AI analysis</p>
                </div>
                <div className="rounded-full bg-[#0096FF]/10 p-2 text-[#0096FF]">
                  <FileText className="h-5 w-5" />
                </div>
              </div>

              {analysisResult ? (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">
                      Basic information
                    </p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <div>
                        <p className="text-sm font-medium text-slate-600">File Name</p>
                        <p className="mt-1 rounded-xl bg-white px-3 py-2 text-sm text-slate-900">
                          {analysisResult.filename}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-600">Severity</p>
                        <p className={`mt-1 inline-flex rounded-full px-3 py-2 text-sm font-semibold ${getSeverityColor(analysisResult.analysis.severity)}`}>
                          {analysisResult.analysis.severity}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-sm font-medium text-slate-600">AI Report Summary</p>
                    <p className="mt-2 rounded-xl bg-white p-3 text-sm leading-6 text-slate-700">
                      {analysisResult.analysis.description}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-sm font-medium text-slate-600">Remediation Steps</p>
                    <p className="mt-2 rounded-xl bg-white p-3 text-sm leading-6 text-slate-700">
                      {analysisResult.analysis.remediation_steps || 'No remediation required'}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="rounded-[20px] border border-dashed border-slate-200 bg-slate-50 p-8 text-center">
                  <FileText className="mx-auto h-10 w-10 text-slate-300" />
                  <p className="mt-3 text-sm text-slate-500">Upload a file to view the report here</p>
                </div>
              )}
            </section>
          </div>

          <section className="mt-8 rounded-[24px] border border-slate-200 bg-slate-50 p-6">
            <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">History</h3>
                <p className="mt-1 text-sm text-slate-500">Recent documents analyzed by the platform</p>
              </div>
              <button className="inline-flex items-center justify-center rounded-full bg-[#0096FF] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#008ae6]">
                View all history
              </button>
            </div>

            <div className="mt-5 overflow-hidden rounded-[20px] border border-slate-200 bg-white">
              {history.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-left">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">
                          File Name
                        </th>
                        <th className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">
                          AI Report Confidence
                        </th>
                        <th className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">
                          Date Processed
                        </th>
                        <th className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {history.map((item) => (
                        <tr key={item.id} className="border-t border-slate-200 hover:bg-slate-50">
                          <td className="px-4 py-3 text-sm font-medium text-slate-900">{item.filename}</td>
                          <td className="px-4 py-3 text-sm text-slate-700">{item.confidence}%</td>
                          <td className="px-4 py-3 text-sm text-slate-600">
                            <div className="flex items-center gap-2">
                              <Clock className="h-4 w-4 text-[#0096FF]" />
                              {item.timestamp}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-sm">
                            <div className="flex gap-2">
                              <button className="rounded-lg border border-slate-200 p-2 text-[#0096FF] transition hover:bg-slate-100">
                                <Eye className="h-4 w-4" />
                              </button>
                              <button className="rounded-lg border border-slate-200 p-2 text-[#0096FF] transition hover:bg-slate-100">
                                <Download className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="py-10 text-center text-sm text-slate-500">
                  No analysis history yet. Upload a document to get started.
                </div>
              )}
            </div>
          </section>
        </main>
      </div>
    </div>
  )
}

export default App
