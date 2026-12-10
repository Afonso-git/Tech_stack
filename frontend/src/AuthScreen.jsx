import { useState } from 'react'
import { FileText } from 'lucide-react'
import { login, register } from './api'

const inputClass =
  'mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#0096FF] focus:bg-white'

export default function AuthScreen({ onAuthenticated, notice }) {
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ username: '', email: '', password: '' })
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const update = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      const user =
        mode === 'login'
          ? await login(form.username, form.password)
          : await register(form.username, form.email, form.password)
      onAuthenticated(user)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const switchMode = () => {
    setMode(mode === 'login' ? 'register' : 'login')
    setError(null)
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10 text-slate-800">
      <div className="w-full max-w-md rounded-[32px] bg-white p-8 shadow-2xl shadow-slate-900/10 ring-1 ring-slate-200/40">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-950">
            <FileText className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-slate-400">AI Log Analyzer</p>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              {mode === 'login' ? 'Sign in' : 'Create account'}
            </h1>
          </div>
        </div>

        {notice && <p className="mt-6 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{notice}</p>}

        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-sm font-medium text-slate-600">
            {mode === 'login' ? 'Username or email' : 'Username'}
            <input
              className={inputClass}
              value={form.username}
              onChange={update('username')}
              autoComplete="username"
              required
            />
          </label>
          {mode === 'register' && (
            <label className="block text-sm font-medium text-slate-600">
              Email
              <input
                className={inputClass}
                type="email"
                value={form.email}
                onChange={update('email')}
                autoComplete="email"
                required
              />
            </label>
          )}
          <label className="block text-sm font-medium text-slate-600">
            Password
            <input
              className={inputClass}
              type="password"
              value={form.password}
              onChange={update('password')}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              minLength={mode === 'register' ? 8 : undefined}
              required
            />
          </label>

          {error && (
            <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-2xl bg-[#0096FF] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#008ae6] disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {submitting ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          {mode === 'login' ? 'No account yet?' : 'Already have an account?'}{' '}
          <button type="button" onClick={switchMode} className="font-semibold text-[#0096FF] hover:underline">
            {mode === 'login' ? 'Create one' : 'Sign in'}
          </button>
        </p>
      </div>
    </div>
  )
}
