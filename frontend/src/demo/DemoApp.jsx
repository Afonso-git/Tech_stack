import App from '../App'
import { recordings } from './demoApi'

export default function DemoApp() {
  return <App user={{ username: 'demo' }} demo={recordings} />
}
