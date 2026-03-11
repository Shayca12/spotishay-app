import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../services/api'
import SongList from '../components/SongList'
import { usePlayer } from '../context/PlayerContext'
import { extractColor } from '../utils/colorExtract'

export default function AlbumPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { playSong } = usePlayer()
  const [album, setAlbum] = useState(null)
  const [bgColor, setBgColor] = useState('#535353')

  useEffect(() => {
    api.get(`/songs/spotify/album/${id}`).then((res) => {
      setAlbum(res.data)
      if (res.data.cover_art) {
        extractColor(res.data.cover_art).then(setBgColor)
      }
    })
  }, [id])

  if (!album) {
    return (
      <div style={{ padding: '64px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 24 }}>
          <div className="skeleton" style={{ width: 220, height: 220, borderRadius: 6, flexShrink: 0 }} />
          <div>
            <div className="skeleton" style={{ width: 80, height: 14, marginBottom: 12 }} />
            <div className="skeleton" style={{ width: 300, height: 40, marginBottom: 12 }} />
            <div className="skeleton" style={{ width: 200, height: 16 }} />
          </div>
        </div>
      </div>
    )
  }

  const totalDuration = album.songs.reduce((sum, s) => sum + (s.duration || 0), 0)
  const formatTotal = () => {
    const m = Math.floor(totalDuration / 60)
    return `${m} min`
  }

  const handlePlayAll = () => {
    if (album.songs.length > 0) {
      playSong(album.songs[0], album.songs, album.name)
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
            {album.cover_art ? (
              <img src={album.cover_art} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <svg width="64" height="64" viewBox="0 0 16 16" fill="var(--text-subdued)">
                <path d="M6 2.984V8a1 1 0 1 0 0 2V2.984zm7-1.3v7.268A1.5 1.5 0 1 1 11.5 8V5l-4 .905V11.5A1.5 1.5 0 1 1 6 10.768V2.394l7-1.71z"/>
              </svg>
            )}
          </div>
          <div>
            <p style={{ color: '#fff', fontSize: 12, fontWeight: 600, textTransform: 'uppercase', marginBottom: 8 }}>
              Album
            </p>
            <h1 style={{ color: '#fff', fontSize: 48, fontWeight: 800, marginBottom: 12, lineHeight: 1.1 }}>
              {album.name}
            </h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span
                style={{ color: '#fff', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}
                onClick={() => navigate(`/artist/${album.artist_id}`)}
              >
                {album.artist}
              </span>
              <span style={{ color: 'rgba(255,255,255,0.5)' }}>·</span>
              <span style={{ color: 'rgba(255,255,255,0.7)', fontSize: 14 }}>
                {album.release_date?.split('-')[0]} · {album.songs.length} songs, {formatTotal()}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px 24px' }}>
        <button onClick={handlePlayAll} style={styles.playBtn}>
          <svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor"><path d="M3 1.713a.7.7 0 0 1 1.05-.607l10.89 6.288a.7.7 0 0 1 0 1.212L4.05 14.894A.7.7 0 0 1 3 14.288V1.713z"/></svg>
        </button>
      </div>

      {/* Track list */}
      <div style={{ padding: '0 8px' }}>
        <SongList songs={album.songs} showAlbum={false} source={album.name} />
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
