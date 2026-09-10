import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import ReferenceTuning from './ReferenceTuning.jsx'

const isReferencePage = window.location.pathname === '/reference'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {isReferencePage ? <ReferenceTuning /> : <App />}
  </StrictMode>,
)
