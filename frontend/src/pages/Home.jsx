import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import Card from '../components/Card'
import CardRow from '../components/CardRow'
import { usePlayer } from '../context/PlayerContext'

const SECTION_LABELS = {
  'pop hits 2024': 'Popular Right Now',
  'hip hop': 'Hip Hop',
  'rock classics': 'Rock Classics',
  'chill vibes': 'Chill Vibes',
}

export default function Home() {
  const [sections, setSections] = useState({})
  const [playlists, setPlaylists] = useState([])
  const [spotifyError, setSpotifyError] = useState(null)
  const { playSong } = usePlayer()
  const navigate = useNavigate()

  useEffect(() => {
    api.get('/songs/spotify/browse').then((res) => setSections(res.data)).catch((err) => {
      setSpotifyError('Could not connect to Spotify. Check your API credentials.')
    })
    api.get('/playlists').then((res) => setPlaylists(res.data)).catch(() => {})
  }, [])

  const getGreeting = () => {
    const h = new Date().getHours()
    if (h < 12) return 'Good morning'
    if (h < 18) return 'Good afternoon'
    return 'Good evening'
  }

  // Quick picks from user playlists
  const quickPicks = playlists.slice(0, 8).map((pl) => ({
    id: `pl-${pl.id}`,
    name: pl.name,
    image: pl.songs?.[0]?.cover_art || null,
    path: `/playlist/${pl.id}`,
  }))

  return (
    <div style={{ padding: '0 24px 24px', minHeight: '100%' }}>
      {/* Greeting */}
      <div style={{ padding: '16px 0 24px' }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, color: '#fff' }}>{getGreeting()}</h1>
      </div>

      {spotifyError && (
        <div style={{
          background: 'rgba(241, 94, 108, 0.1)',
          border: '1px solid rgba(241, 94, 108, 0.3)',
          borderRadius: 8,
          padding: '12px 16px',
          marginBottom: 24,
          color: '#f15e6c',
          fontSize: 14,
        }}>
          {spotifyError}
        </div>
      )}

      {/* Quick pick grid */}
      {quickPicks.length > 0 && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
          gap: 8,
          marginBottom: 32,
        }}>
          {quickPicks.map((item) => (
            <div
              key={item.id}
              onClick={() => navigate(item.path)}
              style={quickPickStyle}
              onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.15)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.07)'}
            >
              <div style={{
                width: 48,
                height: 48,
                borderRadius: 4,
                background: '#282828',
                overflow: 'hidden',
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                {item.image ? (
                  <img src={item.image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <span style={{ color: '#535353', fontSize: 18 }}>&#9835;</span>
                )}
              </div>
              <span style={{ fontSize: 13, fontWeight: 600, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {item.name}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Browse sections from Spotify search */}
      {Object.entries(sections).map(([key, section]) => {
        const albums = section.albums || []
        if (albums.length === 0) return null
        return (
          <CardRow key={key} title={SECTION_LABELS[key] || key}>
            {albums.slice(0, 6).map((album) => (
              <Card
                key={album.id}
                title={album.name}
                subtitle={album.artist}
                image={album.cover_art}
                onClick={() => navigate(`/album/${album.id}`)}
              />
            ))}
          </CardRow>
        )
      })}

      {/* User Playlists */}
      {playlists.length > 0 && (
        <CardRow title="Your Playlists">
          {playlists.map((pl) => (
            <Card
              key={pl.id}
              title={pl.name}
              subtitle={`${pl.song_count || pl.songs?.length || 0} songs`}
              image={pl.songs?.[0]?.cover_art || null}
              onClick={() => navigate(`/playlist/${pl.id}`)}
            />
          ))}
        </CardRow>
      )}

      {/* Empty state */}
      {Object.keys(sections).length === 0 && playlists.length === 0 && !spotifyError && (
        <div style={{ textAlign: 'center', paddingTop: 64, color: 'var(--text-secondary)' }}>
          <p style={{ fontSize: 20, fontWeight: 600, color: '#fff', marginBottom: 8 }}>Welcome to Spotishay</p>
          <p style={{ fontSize: 14 }}>Search for music to start listening</p>
        </div>
      )}
    </div>
  )
}

const quickPickStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  background: 'rgba(255,255,255,0.07)',
  borderRadius: 6,
  overflow: 'hidden',
  cursor: 'pointer',
  transition: 'background 0.2s',
  height: 48,
}
