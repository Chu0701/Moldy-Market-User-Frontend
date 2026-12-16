import './index.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { AppProviders } from '@/app/providers/AppProviders'
import { restoreSession } from '@/services/auth/authService'
import App from './App.jsx'
import './i18n'

void restoreSession().finally(() => {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <AppProviders>
        <App />
      </AppProviders>
    </StrictMode>,
  )
})
