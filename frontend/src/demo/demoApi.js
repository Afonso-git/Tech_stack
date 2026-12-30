/**
 * Stand-in for the backend in the online demo: same paths and response shapes as the real API,
 * but every analysis is an answer recorded earlier from the real model (see backend/evaluate.py --record).
 * Nothing leaves the browser, and the history lasts until the page is reloaded.
 */
import recordings from './recordings.json'

const SCAN_DELAY_MS = 900

export function createDemoApi(data = recordings, delay = SCAN_DELAY_MS) {
  let scans = []
  let nextId = 1

  const findScan = (id) => {
    const scan = scans.find((item) => item.id === Number(id))
    if (!scan) throw new Error('Scan not found')
    return scan
  }

  const createScan = async (body) => {
    const file = body.get('file')
    const sample = data.samples.find((item) => item.filename === file.name)
    if (!sample) throw new Error('The online demo only has answers for the sample logs.')
    await new Promise((resolve) => setTimeout(resolve, delay))
    const scan = { id: nextId++, created_at: new Date().toISOString(), ...sample }
    scans = [scan, ...scans]
    return { scan_id: scan.id, filename: scan.filename, analysis: scan.analysis }
  }

  return async function demoRequest(path, { method = 'GET', body } = {}) {
    const [, resource, id] = path.split('/')
    if (method === 'GET' && path === '/') return { status: 'ok', model: `${data.model} (recorded)` }
    if (method === 'POST' && path === '/scan') return createScan(body)
    if (resource === 'scans' && !id) return scans.map(({ log_content: _, ...summary }) => summary)
    if (resource === 'scans' && method === 'GET') return { ...findScan(id) }
    if (resource === 'scans' && method === 'DELETE') {
      const { id: scanId } = findScan(id)
      scans = scans.filter((item) => item.id !== scanId)
      return null
    }
    throw new Error(`Not available in the demo: ${method} ${path}`)
  }
}

export const demoRequest = createDemoApi()
export { recordings }
