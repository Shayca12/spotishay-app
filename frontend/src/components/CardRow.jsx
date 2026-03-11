export default function CardRow({ title, children, onShowAll }) {
  return (
    <div style={{ marginBottom: 32 }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'baseline',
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
              fontWeight: 700,
              cursor: 'pointer',
              letterSpacing: 0.5,
              transition: 'color 0.15s',
            }}
            onMouseEnter={(e) => e.currentTarget.style.color = '#fff'}
            onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-secondary)'}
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
