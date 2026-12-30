import { vi } from 'vitest'

export const BRUTE_FORCE = {
  detected_vulnerability: 'Brute Force',
  severity: 'HIGH',
  description: '48 failed logins for root.',
  remediation_steps: '1. Disable root login.',
}

export const SCAN = { id: 7, filename: 'auth.log', created_at: '2026-12-09T03:14:10Z', analysis: BRUTE_FORCE }

/** Replaces fetch with a table of routes: { 'GET /scans': [status, body] }. Returns the mock to inspect calls. */
export function mockFetch(routes) {
  const fetchMock = vi.fn(async (url, { method = 'GET' } = {}) => {
    const route = `${method} ${new URL(url).pathname}`
    if (!routes[route]) throw new Error(`Unexpected request: ${route}`)
    const [status, body] = routes[route]
    return new Response(body === undefined ? null : JSON.stringify(body), { status })
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

export const requests = (fetchMock) => fetchMock.mock.calls.map(([url, options]) => `${options?.method ?? 'GET'} ${new URL(url).pathname}`)
