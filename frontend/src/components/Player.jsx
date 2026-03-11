import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePlayer } from '../context/PlayerContext'
import api from '../services/api'
import { useToast } from '../context/ToastContext'

export default function Player({ onToggleQueue, showQueue, onToggleNowPlaying, showNowPlaying }) {
  const {
    currentSong, isPlaying, currentTime, duration, volume,
    shuffle, repeat, error, togglePlay, next, prev, seek, setVolume,
    toggleShuffle, toggleRepeat,
  } = usePlayer()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [liked, setLiked] = useState(false)
  const [hoverProgress, setHoverProgress] = useState(false)
  const [hoverVolume, setHoverVolume] = useState(false)
  const [prevVolume, setPrevVolume] = useState(0.7)

  const formatTime = (t) => {
    if (!t || isNaN(t)) return '0:00'
    const m = Math.floor(t / 60)
    const s = Math.floor(t % 60)
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  const progress = duration ? (currentTime / duration) * 100 : 0

  const handleLike = async () => {
    if (!currentSong) return
    if (liked) {
      await api.delete(`/songs/${currentSong.id}/like`)
      setLiked(false)
      showToast('Removed from Liked Songs')
    } else {
      await api.post(`/songs/${currentSong.id}/like`, { track_data: currentSong })
      setLiked(true)
      showToast('Added to Liked Songs')
    }
  }

  const toggleMute = () => {
    if (volume > 0) {
      setPrevVolume(volume)
      setVolume(0)
    } else {
      setVolume(prevVolume)
    }
  }

  const VolumeIcon = () => {
    if (volume === 0) return '🔇'
    if (volume < 0.3) return '🔈'
    if (volume < 0.7) return '🔉'
    return '🔊'
  }

  return (
    <div style={styles.player}>
      {/* Left: Song Info */}
      <div style={styles.left}>
        {currentSong ? (
          <>
            <div
              style={styles.thumb}
              onClick={onToggleNowPlaying}
              title="Expand Now Playing"
            >
              {currentSong.cover_art ? (
                <img src={currentSong.cover_art} alt="" style={styles.thumbImg} />
              ) : (
                <span style={{ color: '#535353', fontSize: 20 }}>&#9835;</span>
              )}
            </div>
            <div style={styles.meta}>
              <div
                style={styles.songTitle}
                onClick={() => currentSong.album_id && navigate(`/album/${currentSong.album_id}`)}
              >
                {currentSong.title}
              </div>
              <div
                style={{
                  ...styles.songArtist,
                  ...(error ? { color: '#f15e6c' } : {}),
                }}
                onClick={() => !error && currentSong.artist_id && navigate(`/artist/${currentSong.artist_id}`)}
              >
                {error || currentSong.artist}
              </div>
            </div>
            <button onClick={handleLike} style={{
              background: 'none',
              border: 'none',
              color: liked ? 'var(--accent-green)' : 'var(--text-secondary)',
              fontSize: 16,
              cursor: 'pointer',
              padding: 4,
            }}>
              {liked ? '♥' : '♡'}
            </button>
          </>
        ) : (
          <div style={styles.meta}>
            <div style={styles.songArtist}>{error || 'Not playing'}</div>
          </div>
        )}
      </div>

      {/* Center: Controls + Progress */}
      <div style={styles.center}>
        <div style={styles.buttons}>
          <button
            onClick={toggleShuffle}
            style={{ ...styles.controlBtn, color: shuffle ? 'var(--accent-green)' : 'var(--text-secondary)' }}
            title="Shuffle"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M13.151.922a.75.75 0 1 0-1.06 1.06L13.109 3H11.16a3.75 3.75 0 0 0-2.873 1.34l-6.173 7.356A2.25 2.25 0 0 1 .39 12.5H0V14h.391a3.75 3.75 0 0 0 2.873-1.34l6.173-7.356a2.25 2.25 0 0 1 1.724-.804h1.947l-1.017 1.018a.75.75 0 0 0 1.06 1.06L15.98 3.75 13.15.922zM.391 3.5H0V2h.391c1.109 0 2.16.49 2.873 1.34L4.89 5.277l-.979 1.167-1.796-2.14A2.25 2.25 0 0 0 .39 3.5z"/><path d="m7.5 10.723.98-1.167 1.796 2.14a2.25 2.25 0 0 0 1.724.804h1.947l-1.017-1.018a.75.75 0 1 1 1.06-1.06l2.829 2.828-2.829 2.828a.75.75 0 1 1-1.06-1.06L13.109 13H11.16a3.75 3.75 0 0 1-2.873-1.34L7.5 10.723z"/></svg>
            {shuffle && <span style={styles.activeIndicator} />}
          </button>
          <button onClick={prev} style={styles.controlBtn} title="Previous">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M3.3 1a.7.7 0 0 1 .7.7v5.15l9.95-5.744a.7.7 0 0 1 1.05.606v12.575a.7.7 0 0 1-1.05.607L4 9.149V14.3a.7.7 0 0 1-.7.7H2.7a.7.7 0 0 1-.7-.7V1.7a.7.7 0 0 1 .7-.7h.6z"/></svg>
          </button>
          <button onClick={togglePlay} style={styles.playBtn} title={isPlaying ? 'Pause' : 'Play'}>
            {isPlaying ? (
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M2.7 1a.7.7 0 0 0-.7.7v12.6a.7.7 0 0 0 .7.7h2.6a.7.7 0 0 0 .7-.7V1.7a.7.7 0 0 0-.7-.7H2.7zm8 0a.7.7 0 0 0-.7.7v12.6a.7.7 0 0 0 .7.7h2.6a.7.7 0 0 0 .7-.7V1.7a.7.7 0 0 0-.7-.7h-2.6z"/></svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M3 1.713a.7.7 0 0 1 1.05-.607l10.89 6.288a.7.7 0 0 1 0 1.212L4.05 14.894A.7.7 0 0 1 3 14.288V1.713z"/></svg>
            )}
          </button>
          <button onClick={next} style={styles.controlBtn} title="Next">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M12.7 1a.7.7 0 0 0-.7.7v5.15L2.05 1.107A.7.7 0 0 0 1 1.712v12.575a.7.7 0 0 0 1.05.607L12 9.149V14.3a.7.7 0 0 0 .7.7h.6a.7.7 0 0 0 .7-.7V1.7a.7.7 0 0 0-.7-.7h-.6z"/></svg>
          </button>
          <button
            onClick={toggleRepeat}
            style={{ ...styles.controlBtn, color: repeat !== 'off' ? 'var(--accent-green)' : 'var(--text-secondary)' }}
            title={`Repeat: ${repeat}`}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M0 4.75A3.75 3.75 0 0 1 3.75 1h8.5A3.75 3.75 0 0 1 16 4.75v5a3.75 3.75 0 0 1-3.75 3.75H9.81l1.018 1.018a.75.75 0 1 1-1.06 1.06L6.939 12.75l2.829-2.828a.75.75 0 1 1 1.06 1.06L9.811 12h2.439a2.25 2.25 0 0 0 2.25-2.25v-5a2.25 2.25 0 0 0-2.25-2.25h-8.5A2.25 2.25 0 0 0 1.5 4.75v5A2.25 2.25 0 0 0 3.75 12H5v1.5H3.75A3.75 3.75 0 0 1 0 9.75v-5z"/></svg>
            {repeat === 'one' && <span style={{ position: 'absolute', fontSize: 8, fontWeight: 700, top: -2, right: -2 }}>1</span>}
            {repeat !== 'off' && <span style={styles.activeIndicator} />}
          </button>
        </div>

        {/* Progress bar */}
        <div style={styles.progressRow}>
          <span style={styles.time}>{formatTime(currentTime)}</span>
          <div
            style={{
              ...styles.progressBar,
              height: hoverProgress ? 6 : 4,
            }}
            onMouseEnter={() => setHoverProgress(true)}
            onMouseLeave={() => setHoverProgress(false)}
            onClick={(e) => {
              if (!duration || !isFinite(duration)) return
              const rect = e.currentTarget.getBoundingClientRect()
              const pct = (e.clientX - rect.left) / rect.width
              seek(pct * duration)
            }}
          >
            <div style={{
              ...styles.progressFill,
              width: `${progress}%`,
              background: hoverProgress ? 'var(--accent-green)' : '#fff',
            }}>
              {hoverProgress && (
                <div style={{
                  position: 'absolute',
                  right: -6,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: 12,
                  height: 12,
                  borderRadius: '50%',
                  background: '#fff',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.3)',
                }} />
              )}
            </div>
          </div>
          <span style={styles.time}>{formatTime(duration)}</span>
        </div>
      </div>

      {/* Right: Volume + extras */}
      <div style={styles.right}>
        <button
          onClick={onToggleNowPlaying}
          style={{ ...styles.extraBtn, color: showNowPlaying ? 'var(--accent-green)' : 'var(--text-secondary)' }}
          title="Now Playing View"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M11.196 8 6 5v6l5.196-3z"/><path d="M1 1h14v14H1V1zm1 1v12h12V2H2z"/></svg>
        </button>
        <button
          onClick={onToggleQueue}
          style={{ ...styles.extraBtn, color: showQueue ? 'var(--accent-green)' : 'var(--text-secondary)' }}
          title="Queue"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M15 15H1v-1.5h14V15zm0-4.5H1V9h14v1.5zm-14-7A2.5 2.5 0 0 1 3.5 1h9a2.5 2.5 0 0 1 0 5h-9A2.5 2.5 0 0 1 1 3.5zm2.5-1a1 1 0 0 0 0 2h9a1 1 0 1 0 0-2h-9z"/></svg>
        </button>
        <button onClick={toggleMute} style={styles.extraBtn} title="Volume">
          <span style={{ fontSize: 14 }}><VolumeIcon /></span>
        </button>
        <div
          style={styles.volumeBar}
          onMouseEnter={() => setHoverVolume(true)}
          onMouseLeave={() => setHoverVolume(false)}
        >
          <div
            style={styles.volumeTrack}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect()
              setVolume(Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)))
            }}
          >
            <div style={{
              height: '100%',
              width: `${volume * 100}%`,
              background: hoverVolume ? 'var(--accent-green)' : '#fff',
              borderRadius: 2,
              position: 'relative',
            }}>
              {hoverVolume && (
                <div style={{
                  position: 'absolute',
                  right: -6,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: 12,
                  height: 12,
                  borderRadius: '50%',
                  background: '#fff',
                }} />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

const styles = {
  player: {
    height: 72,
    background: '#000',
    display: 'flex',
    alignItems: 'center',
    padding: '0 16px',
    gap: 8,
    flexShrink: 0,
  },
  left: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    width: 240,
    minWidth: 180,
  },
  thumb: {
    width: 56,
    height: 56,
    background: '#282828',
    borderRadius: 4,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    flexShrink: 0,
    cursor: 'pointer',
  },
  thumbImg: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  meta: {
    overflow: 'hidden',
    flex: 1,
    minWidth: 0,
  },
  songTitle: {
    color: '#fff',
    fontSize: 13,
    fontWeight: 500,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    cursor: 'pointer',
  },
  songArtist: {
    color: 'var(--text-secondary)',
    fontSize: 11,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    cursor: 'pointer',
  },
  center: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 4,
    maxWidth: 700,
    margin: '0 auto',
  },
  buttons: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  controlBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    padding: 8,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderRadius: '50%',
    transition: 'color 0.15s',
  },
  activeIndicator: {
    position: 'absolute',
    bottom: 2,
    left: '50%',
    transform: 'translateX(-50%)',
    width: 4,
    height: 4,
    borderRadius: '50%',
    background: 'var(--accent-green)',
  },
  playBtn: {
    background: '#fff',
    border: 'none',
    borderRadius: '50%',
    width: 32,
    height: 32,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    color: '#000',
    transition: 'transform 0.1s',
  },
  progressRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    width: '100%',
  },
  time: {
    color: 'var(--text-secondary)',
    fontSize: 11,
    minWidth: 35,
    textAlign: 'center',
    fontVariantNumeric: 'tabular-nums',
  },
  progressBar: {
    flex: 1,
    background: 'rgba(255,255,255,0.2)',
    borderRadius: 2,
    cursor: 'pointer',
    position: 'relative',
    transition: 'height 0.1s',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
    position: 'relative',
    transition: 'width 0.1s linear',
  },
  right: {
    display: 'flex',
    alignItems: 'center',
    gap: 4,
    width: 240,
    justifyContent: 'flex-end',
  },
  extraBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    padding: 8,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  volumeBar: {
    width: 100,
    padding: '4px 0',
    cursor: 'pointer',
  },
  volumeTrack: {
    height: 4,
    background: 'rgba(255,255,255,0.2)',
    borderRadius: 2,
    position: 'relative',
  },
}
