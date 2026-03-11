import { usePlayer } from '../context/PlayerContext'

export default function QueuePanel() {
  const {
    currentSong, queue, manualQueue, currentIndex, queueSource,
    removeFromQueue, clearManualQueue, playSong,
  } = usePlayer()

  const upcomingFromSource = queue.slice(currentIndex + 1)

  return (
    <div style={styles.panel}>
      <h3 style={styles.heading}>Queue</h3>

      {/* Now Playing */}
      {currentSong && (
        <div style={styles.section}>
          <div style={styles.sectionTitle}>Now playing</div>
          <QueueItem song={currentSong} active />
        </div>
      )}

      {/* Manual Queue */}
      {manualQueue.length > 0 && (
        <div style={styles.section}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={styles.sectionTitle}>Next in queue</div>
            <button onClick={clearManualQueue} style={styles.clearBtn}>Clear queue</button>
          </div>
          {manualQueue.map((song, i) => (
            <QueueItem
              key={`mq-${i}`}
              song={song}
              onRemove={() => removeFromQueue(i)}
              onClick={() => playSong(song, queue, queueSource)}
            />
          ))}
        </div>
      )}

      {/* From source */}
      {upcomingFromSource.length > 0 && (
        <div style={styles.section}>
          <div style={styles.sectionTitle}>
            Next from: {queueSource || 'queue'}
          </div>
          {upcomingFromSource.slice(0, 20).map((song, i) => (
            <QueueItem
              key={`q-${i}`}
              song={song}
              onClick={() => playSong(song, queue, queueSource)}
            />
          ))}
        </div>
      )}

      {!currentSong && manualQueue.length === 0 && (
        <div style={{ textAlign: 'center', padding: '48px 16px' }}>
          <svg width="48" height="48" viewBox="0 0 16 16" fill="var(--text-subdued)" style={{ marginBottom: 16 }}>
            <path d="M15 15H1v-1.5h14V15zm0-4.5H1V9h14v1.5zm-14-7A2.5 2.5 0 0 1 3.5 1h9a2.5 2.5 0 0 1 0 5h-9A2.5 2.5 0 0 1 1 3.5zm2.5-1a1 1 0 0 0 0 2h9a1 1 0 1 0 0-2h-9z"/>
          </svg>
          <p style={{ color: '#fff', fontSize: 16, fontWeight: 600, marginBottom: 4 }}>Your queue is empty</p>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>Add songs from your library or search</p>
        </div>
      )}
    </div>
  )
}

function QueueItem({ song, active, onRemove, onClick }) {
  return (
    <div
      className="hover-row"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '8px',
        borderRadius: 4,
        cursor: onClick ? 'pointer' : 'default',
        transition: 'background 0.15s',
      }}
      onDoubleClick={onClick}
    >
      <div style={{
        width: 40,
        height: 40,
        borderRadius: 4,
        background: 'var(--bg-surface)',
        flexShrink: 0,
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        {song.cover_art ? (
          <img src={song.cover_art} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <svg width="16" height="16" viewBox="0 0 16 16" fill="var(--text-subdued)">
            <path d="M6 2.984V8a1 1 0 1 0 0 2V2.984zm7-1.3v7.268A1.5 1.5 0 1 1 11.5 8V5l-4 .905V11.5A1.5 1.5 0 1 1 6 10.768V2.394l7-1.71z"/>
          </svg>
        )}
      </div>
      <div style={{ flex: 1, overflow: 'hidden', minWidth: 0 }}>
        <div style={{
          color: active ? 'var(--accent-green)' : '#fff',
          fontSize: 13,
          fontWeight: 500,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}>
          {song.title}
        </div>
        <div style={{ color: 'var(--text-secondary)', fontSize: 11 }}>{song.artist}</div>
      </div>
      {onRemove && (
        <button
          onClick={(e) => { e.stopPropagation(); onRemove() }}
          title="Remove from queue"
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--text-secondary)',
            cursor: 'pointer',
            fontSize: 14,
            padding: 4,
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'color 0.15s',
          }}
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
            <path d="M2.47 2.47a.75.75 0 0 1 1.06 0L8 6.94l4.47-4.47a.75.75 0 1 1 1.06 1.06L9.06 8l4.47 4.47a.75.75 0 1 1-1.06 1.06L8 9.06l-4.47 4.47a.75.75 0 0 1-1.06-1.06L6.94 8 2.47 3.53a.75.75 0 0 1 0-1.06z"/>
          </svg>
        </button>
      )}
    </div>
  )
}

const styles = {
  panel: {
    width: 320,
    background: 'var(--bg-base)',
    borderRadius: 8,
    padding: 16,
    overflow: 'auto',
    height: '100%',
  },
  heading: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 700,
    marginBottom: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    color: 'var(--text-secondary)',
    fontSize: 11,
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  clearBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-secondary)',
    fontSize: 12,
    fontWeight: 600,
    cursor: 'pointer',
    padding: '2px 8px',
    borderRadius: 4,
    transition: 'color 0.15s',
  },
}
