import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import api from '../services/api'
import SongList from '../components/SongList'
import { usePlayer } from '../context/PlayerContext'
import { extractColor } from '../utils/colorExtract'

export default function SpotifyPlaylistPage() {
  const { id } = useParams()
  const { playSong } = usePlayer()
  const [playlist, setPlaylist] = useState(null)
  const [bgColor, setBgColor] = useState('#535353')

  useEffect(() => {
    api.get(`/songs/spotify/playlist/${id}`).then((res) => {
      setPlaylist(res.data)
      if (res.data.image) {
        extractColor(res.data.image).then(setBgColor)
      }
    })
  }, [id])

  if (!playlist) {
    return (
      <div style={{ padding: 32 }}>
        <div className="skeleton" style={{ width: 220, height: 220, marginBottom: 16 }} />
        <div className="skeleton" style={{ width: 300, height: 32, marginBottom: 8 }} />
        <div className="skeleton" style={{ width: 200, height: 20 }} />
      </div>
    )
  }

  const handlePlayAll = () => {
    if (playlist.tracks.length > 0) {
      playSong(playlist.tracks[0], playlist.tracks, playlist.name)
    }
  }

  return (
    <div style={{ minHeight: '100%' }}>
      {/* Header */}
      <div style={{
        background: `linear-gradient(180deg, ${bgColor}, ${bgColor}66 40%, transparent)`,
        padding: '64px 24px 24px',
      }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 24 }}>
          <div style={styles.cover}>
            {playlist.image ? (
              <img src={playlist.image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <span style={{ fontSize: 64, color: '#535353' }}>&#9835;</span>
            )}
          </div>
          <div>
            <p style={{ color: '#fff', fontSize: 12, fontWeight: 600, textTransform: 'uppercase', marginBottom: 8 }}>
              Playlist
            </p>
            <h1 style={{ color: '#fff', fontSize: 48, fontWeight: 800, marginBottom: 8, lineHeight: 1.1 }}>
              {playlist.name}
            </h1>
            {playlist.description && (
              <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: 14, marginBottom: 8 }}>{playlist.description}</p>
            )}
            <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: 14 }}>
              {playlist.tracks.length} songs
            </p>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px 24px' }}>
        <button onClick={handlePlayAll} style={styles.playBtn} disabled={playlist.tracks.length === 0}>
          <svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor"><path d="M3 1.713a.7.7 0 0 1 1.05-.607l10.89 6.288a.7.7 0 0 1 0 1.212L4.05 14.894A.7.7 0 0 1 3 14.288V1.713z"/></svg>
        </button>
      </div>

      {/* Tracks */}
      <div style={{ padding: '0 8px' }}>
        <SongList songs={playlist.tracks} source={playlist.name} />
      </div>
    </div>
  )
}

const styles = {
  cover: {
    width: 220,
    height: 220,
    borderRadius: 6,
    background: '#282828',
    flexShrink: 0,
    overflow: 'hidden',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
  },
  playBtn: {
    width: 56,
    height: 56,
    borderRadius: '50%',
    background: 'var(--accent-green)',
    border: 'none',
    color: '#000',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
  },
}
