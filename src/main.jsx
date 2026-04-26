import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import App from './AppRework.jsx'
import StartupErrorBoundary from './components/shell/StartupErrorBoundary'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <StartupErrorBoundary>
      <App />
    </StartupErrorBoundary>
  </StrictMode>,
)
