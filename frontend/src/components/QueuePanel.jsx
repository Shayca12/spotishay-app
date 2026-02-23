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
            <button onClick={clearManualQueue} style={styles.clearBtn}>Clear</button>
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
        <div style={{ color: 'var(--text-secondary)', padding: 16, textAlign: 'center', fontSize: 14 }}>
          Queue is empty
        </div>
      )}
    </div>
  )
}

function QueueItem({ song, active, onRemove, onClick }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '8px 0',
        cursor: onClick ? 'pointer' : 'default',
      }}
      onDoubleClick={onClick}
    >
      <div style={{
        width: 40,
        height: 40,
        borderRadius: 4,
        background: '#282828',
        flexShrink: 0,
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        {song.cover_art ? (
          <img src={song.cover_art} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <span style={{ color: '#535353', fontSize: 16 }}>&#9835;</span>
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
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--text-secondary)',
            cursor: 'pointer',
            fontSize: 14,
            padding: 4,
          }}
        >
          ✕
        </button>
      )}
    </div>
  )
}

const styles = {
  panel: {
    width: 320,
    background: '#121212',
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
    fontSize: 12,
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  clearBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-secondary)',
    fontSize: 12,
    cursor: 'pointer',
    textDecoration: 'underline',
  },
}
