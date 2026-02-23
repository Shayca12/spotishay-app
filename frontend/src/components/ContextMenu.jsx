import { useState, useEffect, useRef } from 'react'

export default function ContextMenu({ x, y, items, onClose }) {
  const ref = useRef(null)

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onClose()
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [onClose])

  // Adjust position if menu would overflow viewport
  const style = {
    position: 'fixed',
    left: Math.min(x, window.innerWidth - 220),
    top: Math.min(y, window.innerHeight - items.length * 36 - 16),
    background: '#282828',
    borderRadius: 4,
    padding: '4px 0',
    minWidth: 200,
    zIndex: 10000,
    boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
  }

  return (
    <div ref={ref} style={style}>
      {items.map((item, i) =>
        item.divider ? (
          <div key={i} style={{ height: 1, background: '#3e3e3e', margin: '4px 0' }} />
        ) : item.submenu ? (
          <SubMenu key={i} item={item} onClose={onClose} />
        ) : (
          <div
            key={i}
            onClick={() => { item.onClick?.(); onClose() }}
            style={{
              padding: '8px 12px',
              color: item.danger ? '#f15e6c' : '#e0e0e0',
              fontSize: 13,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = '#3e3e3e'}
            onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
          >
            {item.icon && <span style={{ fontSize: 15, width: 18, textAlign: 'center' }}>{item.icon}</span>}
            <span>{item.label}</span>
          </div>
        )
      )}
    </div>
  )
}

function SubMenu({ item, onClose }) {
  const [open, setOpen] = useState(false)
  return (
    <div
      style={{ position: 'relative' }}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <div
        style={{
          padding: '8px 12px',
          color: '#e0e0e0',
          fontSize: 13,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
        onMouseEnter={(e) => e.currentTarget.style.background = '#3e3e3e'}
        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {item.icon && <span style={{ fontSize: 15, width: 18, textAlign: 'center' }}>{item.icon}</span>}
          {item.label}
        </span>
        <span style={{ fontSize: 10 }}>&#9654;</span>
      </div>
      {open && (
        <div style={{
          position: 'absolute',
          left: '100%',
          top: 0,
          background: '#282828',
          borderRadius: 4,
          padding: '4px 0',
          minWidth: 180,
          boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
          zIndex: 10001,
        }}>
          {item.submenu.map((sub, i) => (
            <div
              key={i}
              onClick={() => { sub.onClick?.(); onClose() }}
              style={{
                padding: '8px 12px',
                color: '#e0e0e0',
                fontSize: 13,
                cursor: 'pointer',
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = '#3e3e3e'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
            >
              {sub.label}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
