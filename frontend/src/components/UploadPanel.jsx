import { Upload } from 'lucide-react'
import DropZone from './DropZone'
import SamplePicker from '../demo/SamplePicker'

export default function UploadPanel({ file, uploading, samples, onSelect, onScan }) {
  return (
    <section className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200/60">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-slate-500">{samples ? 'Sample logs' : 'Upload Log'}</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-900">Analysis input</h2>
        </div>
        <div className="rounded-full bg-[#0096FF]/10 p-3 text-[#0096FF]">
          <Upload className="h-5 w-5" />
        </div>
      </div>

      {samples ? (
        <SamplePicker samples={samples} selected={file?.name} onSelect={onSelect} disabled={uploading} />
      ) : (
        <DropZone onSelect={onSelect} />
      )}

      <div className="mt-6 rounded-3xl bg-slate-50 p-5 shadow-sm ring-1 ring-slate-200/60">
        {file ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-slate-700">Selected file</p>
              <p className="mt-2 break-all text-base font-semibold text-slate-900">{file.name}</p>
              <p className="text-xs text-slate-500">{(file.size / 1024).toFixed(2)} KB</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                onClick={onScan}
                className="inline-flex items-center justify-center rounded-2xl bg-[#0096FF] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#008ae6] disabled:cursor-not-allowed disabled:bg-slate-300"
                disabled={uploading}
              >
                {uploading ? 'Scanning…' : 'Run Scan'}
              </button>
              <button
                onClick={() => onSelect(null)}
                className="inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Remove
              </button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-500">No file selected yet. {samples ? 'Pick a sample log' : 'Use the drop zone'} above and then press Run Scan.</p>
        )}
      </div>
    </section>
  )
}
