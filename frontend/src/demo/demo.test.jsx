import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { BRUTE_FORCE } from '../test/fakeApi'

vi.mock('./recordings.json', () => ({
  default: {
    model: 'llama3',
    recorded_at: '2026-12-23',
    samples: [{ filename: 'auth.log', log_content: 'Failed password for root', analysis: BRUTE_FORCE }],
  },
}))
vi.stubEnv('VITE_DEMO', 'true')
const { default: DemoApp } = await import('./DemoApp')
const { createDemoApi, recordings } = await import('./demoApi')

const scanBody = (name) => {
  const body = new FormData()
  body.append('file', new File(['x'], name))
  return body
}

test('demo says the answers are recorded, needs no login and never calls the network', async () => {
  const fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
  const user = userEvent.setup()
  render(<DemoApp />)

  expect(screen.getByRole('note')).toHaveTextContent(/recorded answers.*no AI model is running/i)
  await user.click(screen.getByRole('button', { name: 'auth.log' }))
  expect(screen.getByLabelText('Log content')).toHaveTextContent('Failed password for root')
  await user.click(screen.getByRole('button', { name: 'Run Scan' }))

  expect(await screen.findByText('48 failed logins for root.', {}, { timeout: 3000 })).toBeInTheDocument()
  expect(screen.getByText('(recorded llama3 answer)')).toBeInTheDocument()
  expect(fetchMock).not.toHaveBeenCalled()
})

test('demo API keeps a history that can be read and deleted', async () => {
  const api = createDemoApi(recordings, 0)
  const { scan_id: id } = await api('/scan', { method: 'POST', body: scanBody('auth.log') })

  const [summary] = await api('/scans')
  expect(summary).toMatchObject({ id, filename: 'auth.log', analysis: BRUTE_FORCE })
  expect(summary).not.toHaveProperty('log_content')
  expect(await api(`/scans/${id}`)).toHaveProperty('log_content')

  await api(`/scans/${id}`, { method: 'DELETE' })
  expect(await api('/scans')).toEqual([])
  await expect(api(`/scans/${id}`)).rejects.toThrow('Scan not found')
})

test('demo API refuses files it has no recorded answer for', async () => {
  await expect(createDemoApi(recordings, 0)('/scan', { method: 'POST', body: scanBody('mine.log') })).rejects.toThrow(
    /only has answers for the sample logs/,
  )
})
