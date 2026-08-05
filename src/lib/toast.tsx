import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { AlertIcon, CheckIcon, XIcon } from '../components/icons'

type ToastKind = 'error' | 'success' | 'info'

interface ToastItem {
  id: number
  kind: ToastKind
  message: string
  actionLabel?: string
  onAction?: () => void
}

interface ShowToastOptions {
  kind?: ToastKind
  actionLabel?: string
  onAction?: () => void
}

interface ToastContextValue {
  showToast: (message: string, opts?: ShowToastOptions) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const idRef = useRef(0)

  const dismiss = useCallback((id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  const showToast = useCallback((message: string, opts?: ShowToastOptions) => {
    const id = ++idRef.current
    const kind = opts?.kind ?? 'info'
    setToasts(prev => [...prev, { id, kind, message, actionLabel: opts?.actionLabel, onAction: opts?.onAction }])
    if (kind !== 'error') {
      setTimeout(() => dismiss(id), 4000)
    }
  }, [dismiss])

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        className="fixed top-4 right-4 left-4 sm:left-auto z-[100] flex flex-col gap-2 sm:w-full sm:max-w-sm pointer-events-none"
        aria-live="polite"
      >
        {toasts.map(t => (
          <div
            key={t.id}
            role={t.kind === 'error' ? 'alert' : 'status'}
            className={`toast-in pointer-events-auto flex items-start gap-2.5 rounded-xl border px-4 py-3 shadow-2xl text-sm ${
              t.kind === 'error'
                ? 'bg-red-950/90 border-red-500/40 text-red-200'
                : t.kind === 'success'
                ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-200'
                : 'bg-surface-header border-border text-gray-900'
            }`}
          >
            <span className="shrink-0 mt-0.5">
              {t.kind === 'error' ? <AlertIcon className="w-4 h-4" /> : t.kind === 'success' ? <CheckIcon className="w-4 h-4" /> : null}
            </span>
            <span className="flex-1">{t.message}</span>
            {t.actionLabel && t.onAction && (
              <button
                onClick={() => { t.onAction!(); dismiss(t.id) }}
                className="shrink-0 font-semibold underline underline-offset-2 hover:no-underline"
              >
                {t.actionLabel}
              </button>
            )}
            <button
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss notification"
              className="shrink-0 opacity-60 hover:opacity-100 transition-opacity"
            >
              <XIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within a ToastProvider')
  return ctx
}
