import { useRef } from 'react'

export default function CardRow({ title, children, onShowAll }) {
  const scrollRef = useRef(null)

  return (
    <div style={{ marginBottom: 32 }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
        padding: '0 4px',
      }}>
        <h2 style={{
          fontSize: 22,
          fontWeight: 700,
          color: '#fff',
          cursor: onShowAll ? 'pointer' : 'default',
        }} onClick={onShowAll}>
          {title}
        </h2>
        {onShowAll && (
          <button
            onClick={onShowAll}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-secondary)',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              textTransform: 'uppercase',
              letterSpacing: 0.5,
            }}
          >
            Show all
          </button>
        )}
      </div>
      <div
        ref={scrollRef}
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))',
          gap: 16,
        }}
      >
        {children}
      </div>
    </div>
  )
}
