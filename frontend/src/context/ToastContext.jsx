import { createContext, useContext, useState, useCallback } from 'react'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)
  const [timeoutId, setTimeoutId] = useState(null)

  const showToast = useCallback((message, action = null) => {
    if (timeoutId) clearTimeout(timeoutId)
    setToast({ message, action })
    const id = setTimeout(() => setToast(null), 3500)
    setTimeoutId(id)
  }, [timeoutId])

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toast && (
        <div style={{
          position: 'fixed',
          bottom: 88,
          left: '50%',
          transform: 'translateX(-50%)',
          background: '#2e77d0',
          color: '#fff',
          padding: '10px 24px',
          borderRadius: 8,
          fontSize: 14,
          fontWeight: 500,
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          animation: 'slideUp 0.2s ease-out',
          boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
        }}>
          <span>{toast.message}</span>
          {toast.action && (
            <button
              onClick={toast.action.onClick}
              style={{
                background: 'none',
                border: 'none',
                color: '#fff',
                fontWeight: 700,
                cursor: 'pointer',
                textTransform: 'uppercase',
                fontSize: 13,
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
