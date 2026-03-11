import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { useLibrary } from '../context/LibraryContext'
import { useToast } from '../context/ToastContext'

const SUGGESTIONS = [
  'Chill study vibes',
  'Workout energy',
  'Rainy day mood',
  'Road trip anthems',
  '90s nostalgia',
  'Late night feels',
]

export default function AIPlaylistGenerator({ onClose }) {
  const navigate = useNavigate()
  const { fetchPlaylists } = useLibrary()
  const { showToast } = useToast()
  const [prompt, setPrompt] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)

  const handleGenerate = async () => {
    const text = prompt.trim()
    if (!text) return
    setLoading(true)
    setResult(null)
    try {
      const res = await api.post('/ai/generate-playlist', { prompt: text })
      setResult(res.data)
      await fetchPlaylists()
      showToast(`Playlist created with ${res.data.matched} songs`, 'success')
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to generate playlist'
      showToast(msg, 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleGoToPlaylist = () => {
    if (result?.playlist?.id) {
      onClose()
      navigate(`/playlist/${result.playlist.id}`)
    }
  }

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--accent-green)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2a4 4 0 0 1 4 4c0 1.95-1.4 3.58-3.25 3.93L12 22"/>
              <path d="M8 6a4 4 0 0 1 8 0"/>
              <path d="M17 12.5c1.77.5 3 2.07 3 3.87C20 18.92 17.54 21 14.5 21H9.5C6.46 21 4 18.92 4 16.37c0-1.8 1.23-3.37 3-3.87"/>
              <path d="M12 10v2"/>
            </svg>
            <h2 style={{ color: '#fff', fontSize: 20, fontWeight: 700, margin: 0 }}>AI Playlist Generator</h2>
          </div>
          <button onClick={onClose} style={styles.closeBtn}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M2.47 2.47a.75.75 0 0 1 1.06 0L8 6.94l4.47-4.47a.75.75 0 1 1 1.06 1.06L9.06 8l4.47 4.47a.75.75 0 1 1-1.06 1.06L8 9.06l-4.47 4.47a.75.75 0 0 1-1.06-1.06L6.94 8 2.47 3.53a.75.75 0 0 1 0-1.06z"/></svg>
          </button>
        </div>

        {!result ? (
          <>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 16 }}>
              Describe a mood, theme, or activity and AI will create a playlist for you.
            </p>

            {/* Input */}
            <div style={styles.inputRow}>
              <input
                type="text"
                placeholder="e.g., Chill study vibes, workout energy, rainy day..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !loading && handleGenerate()}
                style={styles.input}
                disabled={loading}
                autoFocus
              />
              <button
                onClick={handleGenerate}
                disabled={!prompt.trim() || loading}
                style={{
                  ...styles.generateBtn,
                  opacity: !prompt.trim() || loading ? 0.5 : 1,
                }}
              >
                {loading ? (
                  <span className="spinner-light" style={{ width: 18, height: 18 }} />
                ) : (
                  'Generate'
                )}
              </button>
            </div>

            {/* Suggestions */}
            <div style={{ marginTop: 16 }}>
              <p style={{ color: 'var(--text-secondary)', fontSize: 12, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                Try these
              </p>
              <div style={styles.suggestions}>
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => setPrompt(s)}
                    disabled={loading}
                    style={styles.suggestionChip}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Loading state */}
            {loading && (
              <div style={styles.loadingBox}>
                <div className="spinner" style={{ width: 32, height: 32, marginBottom: 12 }} />
                <p style={{ color: '#fff', fontSize: 14, fontWeight: 600 }}>Creating your playlist...</p>
                <p style={{ color: 'var(--text-secondary)', fontSize: 12 }}>AI is picking songs and searching Spotify</p>
              </div>
            )}
          </>
        ) : (
          /* Result */
          <div>
            <div style={styles.resultHeader}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="var(--accent-green)"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>
              <span style={{ color: '#fff', fontSize: 16, fontWeight: 600 }}>Playlist Created!</span>
            </div>

            <div style={styles.resultCard}>
              <div style={styles.resultCover}>
                {result.playlist?.songs?.[0]?.cover_art ? (
                  <img src={result.playlist.songs[0].cover_art} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <svg width="32" height="32" viewBox="0 0 16 16" fill="var(--text-subdued)"><path d="M6 2.984V8a1 1 0 1 0 0 2V2.984zm7-1.3v7.268A1.5 1.5 0 1 1 11.5 8V5l-4 .905V11.5A1.5 1.5 0 1 1 6 10.768V2.394l7-1.71z"/></svg>
                )}
              </div>
              <div style={{ flex: 1, overflow: 'hidden' }}>
                <p style={{ color: '#fff', fontSize: 16, fontWeight: 700, marginBottom: 4 }}>{result.playlist?.name}</p>
                <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 4 }}>{result.playlist?.description}</p>
                <p style={{ color: 'var(--text-secondary)', fontSize: 12 }}>
                  {result.matched} of {result.total_suggested} songs found on Spotify
                </p>
              </div>
            </div>

            {/* Song list preview */}
            <div style={styles.songPreview}>
              {result.playlist?.songs?.slice(0, 5).map((song, i) => (
                <div key={song.id || i} style={styles.songRow}>
                  <span style={{ color: 'var(--text-secondary)', fontSize: 12, width: 20 }}>{i + 1}</span>
                  <div style={styles.songThumb}>
                    {song.cover_art ? (
                      <img src={song.cover_art} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : null}
                  </div>
                  <div style={{ overflow: 'hidden', flex: 1 }}>
                    <div style={{ color: '#fff', fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{song.title}</div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: 11 }}>{song.artist}</div>
                  </div>
                </div>
              ))}
              {(result.playlist?.songs?.length || 0) > 5 && (
                <p style={{ color: 'var(--text-secondary)', fontSize: 12, textAlign: 'center', padding: '4px 0' }}>
                  + {result.playlist.songs.length - 5} more songs
                </p>
              )}
            </div>

            <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
              <button onClick={handleGoToPlaylist} style={styles.viewBtn}>
                View Playlist
              </button>
              <button onClick={() => { setResult(null); setPrompt('') }} style={styles.newBtn}>
                Generate Another
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(0,0,0,0.7)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10000,
  },
  modal: {
    background: '#282828',
    borderRadius: 12,
    padding: 28,
    width: 480,
    maxWidth: '90vw',
    maxHeight: '85vh',
    overflow: 'auto',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    padding: 4,
  },
  inputRow: {
    display: 'flex',
    gap: 8,
  },
  input: {
    flex: 1,
    background: 'rgba(255,255,255,0.1)',
    border: '1px solid rgba(255,255,255,0.2)',
    borderRadius: 6,
    padding: '12px 14px',
    color: '#fff',
    fontSize: 14,
    outline: 'none',
  },
  generateBtn: {
    background: 'var(--accent-green)',
    color: '#000',
    border: 'none',
    borderRadius: 24,
    padding: '12px 24px',
    fontSize: 14,
    fontWeight: 700,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  suggestions: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 8,
  },
  suggestionChip: {
    background: 'rgba(255,255,255,0.07)',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: 16,
    padding: '6px 14px',
    color: '#fff',
    fontSize: 12,
    cursor: 'pointer',
    transition: 'background 0.15s',
  },
  loadingBox: {
    textAlign: 'center',
    padding: '32px 0 16px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
  },
  resultHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  resultCard: {
    display: 'flex',
    gap: 14,
    alignItems: 'center',
    background: 'rgba(255,255,255,0.05)',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  resultCover: {
    width: 64,
    height: 64,
    borderRadius: 4,
    background: '#181818',
    overflow: 'hidden',
    flexShrink: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  songPreview: {
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
  },
  songRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '4px 0',
  },
  songThumb: {
    width: 32,
    height: 32,
    borderRadius: 2,
    background: '#181818',
    overflow: 'hidden',
    flexShrink: 0,
  },
  viewBtn: {
    flex: 1,
    background: 'var(--accent-green)',
    color: '#000',
    border: 'none',
    borderRadius: 24,
    padding: '12px',
    fontSize: 14,
    fontWeight: 700,
    cursor: 'pointer',
  },
  newBtn: {
    flex: 1,
    background: 'rgba(255,255,255,0.1)',
    color: '#fff',
    border: '1px solid rgba(255,255,255,0.2)',
    borderRadius: 24,
    padding: '12px',
    fontSize: 14,
    fontWeight: 600,
    cursor: 'pointer',
  },
}
