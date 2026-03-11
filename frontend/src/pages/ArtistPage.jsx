import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../services/api'
import SongList from '../components/SongList'
import Card from '../components/Card'
import { usePlayer } from '../context/PlayerContext'
import { extractColor } from '../utils/colorExtract'

export default function ArtistPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { playSong } = usePlayer()
  const [artist, setArtist] = useState(null)
  const [showAll, setShowAll] = useState(false)
  const [bgColor, setBgColor] = useState('#535353')

  useEffect(() => {
    api.get(`/songs/spotify/artist/${id}`).then((res) => {
      setArtist(res.data)
      if (res.data.image) {
        extractColor(res.data.image).then(setBgColor)
      }
    })
  }, [id])

  if (!artist) {
    return (
      <div style={{ padding: '80px 24px' }}>
        <div className="skeleton" style={{ width: 300, height: 64, marginBottom: 12 }} />
        <div className="skeleton" style={{ width: 200, height: 16, marginBottom: 32 }} />
        <div className="skeleton" style={{ width: 56, height: 56, borderRadius: '50%', marginBottom: 24 }} />
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 8 }}>
            <div className="skeleton" style={{ width: 40, height: 40, borderRadius: 4 }} />
            <div>
              <div className="skeleton" style={{ width: 180, height: 14, marginBottom: 4 }} />
              <div className="skeleton" style={{ width: 120, height: 12 }} />
            </div>
          </div>
        ))}
      </div>
    )
  }

  const handlePlayAll = () => {
    if (artist.songs.length > 0) {
      playSong(artist.songs[0], artist.songs, artist.name)
    }
  }

  const displaySongs = showAll ? artist.songs : artist.songs.slice(0, 5)

  return (
    <div style={{ minHeight: '100%' }}>
      {/* Hero header */}
      <div style={{
        background: `linear-gradient(180deg, ${bgColor}, ${bgColor}44 60%, transparent)`,
        padding: '80px 24px 24px',
        position: 'relative',
      }}>
        <h1 style={{
          color: '#fff',
          fontSize: 72,
          fontWeight: 900,
          marginBottom: 12,
          lineHeight: 1,
        }}>
          {artist.name}
        </h1>
        <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: 14 }}>
          {artist.genres?.length > 0 && <span>{artist.genres.slice(0, 3).join(', ')} · </span>}
          {artist.songs.length} popular tracks
        </p>
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px 24px' }}>
        <button onClick={handlePlayAll} style={styles.playBtn}>
          <svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor"><path d="M3 1.713a.7.7 0 0 1 1.05-.607l10.89 6.288a.7.7 0 0 1 0 1.212L4.05 14.894A.7.7 0 0 1 3 14.288V1.713z"/></svg>
        </button>
      </div>

      {/* Popular tracks */}
      <div style={{ padding: '0 24px' }}>
        <h3 style={{ fontSize: 18, fontWeight: 700, color: '#fff', marginBottom: 16 }}>Popular</h3>
        <div style={{ marginLeft: -8, marginRight: -8 }}>
          <SongList songs={displaySongs} source={artist.name} />
        </div>
        {artist.songs.length > 5 && (
          <button
            onClick={() => setShowAll(!showAll)}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-secondary)',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              padding: '8px 0',
              marginTop: 8,
            }}
          >
            {showAll ? 'Show less' : 'See more'}
          </button>
        )}
      </div>

      {/* Discography */}
      {artist.albums && artist.albums.length > 0 && (
        <div style={{ padding: '32px 24px' }}>
          <h3 style={{ fontSize: 18, fontWeight: 700, color: '#fff', marginBottom: 16 }}>Discography</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 16 }}>
            {artist.albums.map((album) => (
              <Card
                key={album.id}
                title={album.name}
                subtitle={album.release_date?.split('-')[0] || ''}
                image={album.cover_art}
                onClick={() => navigate(`/album/${album.id}`)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

const styles = {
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
