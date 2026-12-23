import { useState } from 'react'
import { Upload } from 'lucide-react'

export default function DropZone({ onSelect }) {
  const [dragActive, setDragActive] = useState(false)

  const handleDrag = (e) => {
    e.preventDefault()
    setDragActive(e.type !== 'dragleave')
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragActive(false)
    const dropped = e.dataTransfer.files?.[0]
    if (dropped) onSelect(dropped)
  }

  const handleInput = (e) => {
    const selected = e.target.files?.[0]
    if (selected) onSelect(selected)
    e.target.value = '' // so that the same file can be picked again after "Remove"
  }

  return (
    <label
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
      className={`group relative block cursor-pointer rounded-3xl border-2 p-8 text-center transition focus-within:border-[#0096FF] ${
        dragActive
          ? 'border-[#0096FF] bg-[#E6F4FF]'
          : 'border-slate-200 bg-slate-50 hover:border-[#0096FF]/70 hover:bg-white'
      }`}
    >
      <input type="file" onChange={handleInput} accept=".log,.txt,.csv,.json" className="sr-only" />
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-[28px] bg-[#0096FF]/10 text-[#0096FF] transition group-hover:scale-105">
        <Upload className="h-7 w-7" />
      </span>
      <span className="mt-5 block text-base font-semibold text-slate-900">Select a file or drag it here</span>
      <span className="mt-2 block text-sm text-slate-500">LOG, TXT, CSV, JSON • max 10 MB</span>
    </label>
  )
}
