import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import AuthGate from './AuthGate'
import { apiRequest, getToken, setToken } from './api'
import { mockFetch } from './test/fakeApi'

const ALICE = { id: 1, username: 'alice', email: 'alice@example.com' }
const HOME = { 'GET /': [200, { model: 'llama3' }], 'GET /scans': [200, []], 'GET /auth/me': [200, ALICE] }

test('signs in, sends the token and signs out', async () => {
  const fetchMock = mockFetch({ ...HOME, 'POST /auth/login': [200, { access_token: 'jwt' }] })
  const user = userEvent.setup()
  render(<AuthGate />)

  await user.type(screen.getByLabelText('Username or email'), 'alice')
  await user.type(screen.getByLabelText('Password'), 'correct-horse-1')
  await user.click(screen.getByRole('button', { name: 'Sign in' }))

  expect(await screen.findByText('alice')).toBeInTheDocument()
  const me = fetchMock.mock.calls.find(([url]) => url.endsWith('/auth/me'))
  expect(me[1].headers.Authorization).toBe('Bearer jwt')

  await user.click(screen.getByRole('button', { name: 'Sign out' }))
  expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
  expect(getToken()).toBeNull()
})

test('shows the reason when the login is refused', async () => {
  mockFetch({ 'POST /auth/login': [401, { detail: 'Incorrect username or password' }] })
  const user = userEvent.setup()
  render(<AuthGate />)

  await user.type(screen.getByLabelText('Username or email'), 'alice')
  await user.type(screen.getByLabelText('Password'), 'wrong')
  await user.click(screen.getByRole('button', { name: 'Sign in' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect username or password')
})

test('returns to the sign-in screen when the session expires', async () => {
  setToken('old')
  mockFetch(HOME)
  render(<AuthGate />)
  expect(await screen.findByText('alice')).toBeInTheDocument()

  mockFetch({ 'GET /scans': [401, { detail: 'Invalid or expired token' }] })
  await act(() => apiRequest('/scans').catch(() => {}))

  expect(screen.getByText(/your session has expired/i)).toBeInTheDocument()
  expect(getToken()).toBeNull()
})

test('shows which field failed validation on registration', async () => {
  mockFetch({ 'POST /auth/register': [422, { detail: [{ loc: ['body', 'username'], msg: 'too short' }] }] })
  const user = userEvent.setup()
  render(<AuthGate />)

  await user.click(screen.getByRole('button', { name: 'Create one' }))
  await user.type(screen.getByLabelText('Username'), 'al')
  await user.type(screen.getByLabelText('Email'), 'al@example.com')
  await user.type(screen.getByLabelText('Password'), 'long-enough-1')
  await user.click(screen.getByRole('button', { name: 'Create account' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('username: too short')
})
