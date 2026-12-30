import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import AuthGate from './AuthGate.jsx'

// Compared inline, so that the normal build drops the demo code.
const DemoApp = import.meta.env.VITE_DEMO === 'true' ? lazy(() => import('./demo/DemoApp.jsx')) : null

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {DemoApp ? (
      <Suspense fallback={null}>
        <DemoApp />
      </Suspense>
    ) : (
      <AuthGate />
    )}
  </StrictMode>,
)
