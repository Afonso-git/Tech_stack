import { FileText } from 'lucide-react'
import SeverityBadge from './SeverityBadge'

export default function ReportPanel({ result, recordedModel }) {
  return (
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

      {result ? (
        <div className="space-y-5">
          <div className="rounded-3xl bg-slate-50 p-5 shadow-sm ring-1 ring-slate-200/50">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">Basic information</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-sm font-medium text-slate-600">File Name</p>
                <p className="mt-2 rounded-2xl bg-white px-4 break-words py-3 text-sm text-slate-900 shadow-sm">{result.filename}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-slate-600">Detected Vulnerability</p>
                <p className="mt-2 rounded-2xl bg-white px-4 break-words py-3 text-sm text-slate-900 shadow-sm">{result.analysis.detected_vulnerability}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-slate-600">Severity</p>
                <SeverityBadge severity={result.analysis.severity} className="mt-2 inline-flex px-3 py-2 text-sm" />
              </div>
            </div>
          </div>

          <div className="rounded-3xl bg-slate-50 p-5 shadow-sm ring-1 ring-slate-200/50">
            <p className="text-sm font-medium text-slate-600">
              AI Report Summary
              {recordedModel && <span className="ml-2 font-normal text-slate-500">(recorded {recordedModel} answer)</span>}
            </p>
            <p className="mt-3 rounded-2xl bg-white p-4 text-sm leading-6 text-slate-700 shadow-sm">{result.analysis.description}</p>
          </div>

          <div className="rounded-3xl bg-slate-50 p-5 shadow-sm ring-1 ring-slate-200/50">
            <p className="text-sm font-medium text-slate-600">Remediation Steps</p>
            <p className="mt-3 whitespace-pre-line rounded-2xl bg-white p-4 text-sm leading-6 text-slate-700 shadow-sm">{result.analysis.remediation_steps || 'No remediation required'}</p>
          </div>
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
          <FileText className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3">Your report will appear here after you run the scan.</p>
        </div>
      )}
    </section>
  )
}
