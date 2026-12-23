export default function SamplePicker({ samples, selected, onSelect, disabled }) {
  const active = samples.find((sample) => sample.filename === selected)

  return (
    <div>
      <div className="grid grid-cols-2 gap-3">
        {samples.map((sample) => (
          <button
            key={sample.filename}
            aria-pressed={sample.filename === selected}
            disabled={disabled}
            onClick={() => onSelect(new File([sample.log_content], sample.filename, { type: 'text/plain' }))}
            className={`break-all rounded-2xl border-2 px-4 py-3 text-left text-sm font-semibold transition ${
              sample.filename === selected
                ? 'border-[#0096FF] bg-[#E6F4FF] text-slate-900'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-[#0096FF]/70 hover:bg-white'
            }`}
          >
            {sample.filename}
          </button>
        ))}
      </div>
      {active && (
        <pre aria-label="Log content" tabIndex={0} className="mt-4 max-h-48 overflow-auto rounded-2xl bg-slate-950 p-4 text-xs leading-5 text-slate-200">
          {active.log_content}
        </pre>
      )}
    </div>
  )
}
