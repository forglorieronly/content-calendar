import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import ErrorBoundary from './components/ErrorBoundary.tsx'
import MissingConfig from './components/MissingConfig.tsx'
import { ToastProvider } from './lib/toast.tsx'
import { ConfirmProvider } from './lib/confirm.tsx'
import { isSupabaseConfigured } from './lib/supabase.ts'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      {isSupabaseConfigured ? (
        <ToastProvider>
          <ConfirmProvider>
            <App />
          </ConfirmProvider>
        </ToastProvider>
      ) : (
        <MissingConfig />
      )}
    </ErrorBoundary>
  </StrictMode>,
)
