import { createContext, useContext, useState, useCallback } from 'react'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)
  const [timeoutId, setTimeoutId] = useState(null)

  const showToast = useCallback((message, action = null, variant = 'info') => {
    if (timeoutId) clearTimeout(timeoutId)
    setToast({ message, action, variant })
    const id = setTimeout(() => setToast(null), 3500)
    setTimeoutId(id)
  }, [timeoutId])

  // Keep backward compat - addToast = showToast
  const addToast = showToast

  const bgColor = toast?.variant === 'error' ? '#e74c3c'
    : toast?.variant === 'success' ? 'var(--accent-green)'
    : '#3366cc'

  const textColor = toast?.variant === 'success' ? '#000' : '#fff'

  return (
    <ToastContext.Provider value={{ showToast, addToast }}>
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'fixed',
            bottom: 88,
            left: '50%',
            transform: 'translateX(-50%)',
            background: bgColor,
            color: textColor,
            padding: '12px 24px',
            borderRadius: 8,
            fontSize: 14,
            fontWeight: 500,
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            animation: 'slideUp 0.25s ease-out',
            boxShadow: 'var(--shadow-lg)',
            maxWidth: 'calc(100vw - 32px)',
          }}
        >
          <span>{toast.message}</span>
          {toast.action && (
            <button
              onClick={toast.action.onClick}
              style={{
                background: 'none',
                border: 'none',
                color: textColor,
                fontWeight: 700,
                cursor: 'pointer',
                textTransform: 'uppercase',
                fontSize: 13,
                whiteSpace: 'nowrap',
              }}
            >
              {toast.action.label}
            </button>
          )}
        </div>
      )}
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext)
}
