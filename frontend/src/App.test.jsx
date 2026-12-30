import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import App from './App'
import { BRUTE_FORCE, SCAN, mockFetch, requests } from './test/fakeApi'

const BASE = { 'GET /': [200, { status: 'ok', model: 'llama3' }], 'GET /scans': [200, []] }
const logFile = () => new File(['Failed password for root'], 'auth.log', { type: 'text/plain' })

const renderApp = (routes = {}) => {
  const fetchMock = mockFetch({ ...BASE, ...routes })
  render(<App user={{ username: 'alice' }} onLogout={vi.fn()} />)
  return { fetchMock, user: userEvent.setup() }
}

test('uploads a log and shows the report', async () => {
  const { fetchMock, user } = renderApp({
    'POST /scan': [200, { scan_id: 7, filename: 'auth.log', analysis: BRUTE_FORCE }],
  })

  await user.upload(screen.getByLabelText(/select a file/i), logFile())
  await user.click(screen.getByRole('button', { name: 'Run Scan' }))

  expect(await screen.findByText('Brute Force')).toBeInTheDocument()
  expect(screen.getByText('HIGH')).toBeInTheDocument()
  expect(screen.getByText('1. Disable root login.')).toBeInTheDocument()
  const [, options] = fetchMock.mock.calls.find(([, o]) => o?.method === 'POST')
  expect(options.body.get('file').name).toBe('auth.log')
  await waitFor(() => expect(requests(fetchMock).filter((r) => r === 'GET /scans')).toHaveLength(2))
})

test('shows the API error when the model is unavailable', async () => {
  const { user } = renderApp({ 'POST /scan': [503, { detail: 'Could not reach the AI model' }] })

  await user.upload(screen.getByLabelText(/select a file/i), logFile())
  await user.click(screen.getByRole('button', { name: 'Run Scan' }))

  expect(await screen.findByRole('status')).toHaveTextContent('Scan failed: Could not reach the AI model')
  expect(screen.getByText(/your report will appear here/i)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Run Scan' })).toBeEnabled()
})

test('opens a report from the history', async () => {
  const { user } = renderApp({ 'GET /scans': [200, [SCAN]], 'GET /scans/7': [200, { ...SCAN, log_content: 'x' }] })

  await user.click(screen.getByRole('button', { name: 'History' }))
  await user.click(await screen.findByRole('button', { name: 'View report' }))

  expect(await screen.findByText('48 failed logins for root.')).toBeInTheDocument()
})

test('asks for confirmation before deleting a scan', async () => {
  const { fetchMock, user } = renderApp({ 'GET /scans': [200, [SCAN]], 'DELETE /scans/7': [204] })
  await user.click(screen.getByRole('button', { name: 'History' }))
  const item = within(await screen.findByRole('article', { name: 'auth.log' }))

  await user.click(item.getByRole('button', { name: 'Delete scan' }))
  await user.click(item.getByRole('button', { name: 'Cancel' }))
  expect(requests(fetchMock)).not.toContain('DELETE /scans/7')

  await user.click(item.getByRole('button', { name: 'Delete scan' }))
  await user.click(item.getByRole('button', { name: 'Delete report' }))
  expect(await screen.findByText(/no analysis history yet/i)).toBeInTheDocument()
  expect(requests(fetchMock)).toContain('DELETE /scans/7')
})

test('dashboard counts high-risk scans and shows the API as offline', async () => {
  const low = { ...SCAN, id: 6, analysis: { ...BRUTE_FORCE, severity: 'LOW' } }
  const { user } = renderApp({ 'GET /': [500, {}], 'GET /scans': [200, [SCAN, low]] })
  await user.click(screen.getByRole('button', { name: 'Dashboard' }))

  expect(await screen.findByText('Offline')).toBeInTheDocument()
  expect(screen.getByText('Total Scans').nextSibling).toHaveTextContent('2')
  expect(screen.getByText('High / Critical').nextSibling).toHaveTextContent('1')
})
