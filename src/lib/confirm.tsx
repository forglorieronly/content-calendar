import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { useEscapeKey, useFocusTrap } from './useModalA11y'

interface ConfirmOptions {
  title: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
}

interface PendingConfirm extends ConfirmOptions {
  resolve: (value: boolean) => void
}

interface ConfirmContextValue {
  confirm: (opts: ConfirmOptions) => Promise<boolean>
}

const ConfirmContext = createContext<ConfirmContextValue | null>(null)

function ConfirmDialog({ pending, onClose }: { pending: PendingConfirm; onClose: (result: boolean) => void }) {
  const dialogRef = useRef<HTMLDivElement>(null)
  useEscapeKey(() => onClose(false))
  useFocusTrap(dialogRef)

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 modal-backdrop"
      style={{ backgroundColor: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(4px)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose(false) }}
    >
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        className="bg-surface rounded-2xl w-full max-w-sm shadow-2xl border border-border modal-content p-5"
      >
        <h2 id="confirm-dialog-title" className="text-base font-bold text-gray-900 mb-1.5">{pending.title}</h2>
        {pending.description && (
          <p className="text-sm text-gray-600 mb-5">{pending.description}</p>
        )}
        <div className="flex items-center justify-end gap-2 mt-2">
          <button
            onClick={() => onClose(false)}
            className="px-4 py-2 rounded-xl text-sm font-medium text-gray-500 hover:text-gray-900 hover:bg-surface-hover transition-colors"
          >
            {pending.cancelLabel ?? 'Cancel'}
          </button>
          <button
            onClick={() => onClose(true)}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors ${
              pending.danger
                ? 'bg-red-500 text-white hover:bg-red-600'
                : 'bg-brand-teal text-brand-dark hover:bg-brand-teal-hover'
            }`}
          >
            {pending.confirmLabel ?? 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  )
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<PendingConfirm | null>(null)

  const confirm = useCallback((opts: ConfirmOptions) => {
    return new Promise<boolean>(resolve => {
      setPending({ ...opts, resolve })
    })
  }, [])

  const handleClose = (result: boolean) => {
    pending?.resolve(result)
    setPending(null)
  }

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}
      {pending && <ConfirmDialog pending={pending} onClose={handleClose} />}
    </ConfirmContext.Provider>
  )
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext)
  if (!ctx) throw new Error('useConfirm must be used within a ConfirmProvider')
  return ctx.confirm
}
