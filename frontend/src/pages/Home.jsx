import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import Card from '../components/Card'
import CardRow from '../components/CardRow'
import { useLibrary } from '../context/LibraryContext'

const SECTION_LABELS = {
  'pop hits 2024': 'Popular Right Now',
  'hip hop': 'Hip Hop',
  'rock classics': 'Rock Classics',
  'chill vibes': 'Chill Vibes',
}

export default function Home() {
  const [sections, setSections] = useState({})
  const [spotifyError, setSpotifyError] = useState(null)
  const [loading, setLoading] = useState(true)
  const { playlists } = useLibrary()
  const navigate = useNavigate()

  useEffect(() => {
    api.get('/songs/spotify/browse')
      .then((res) => setSections(res.data))
      .catch(() => {
        setSpotifyError('Could not connect to Spotify. Check your API credentials.')
      })
      .finally(() => setLoading(false))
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
        <h1 style={{ fontSize: 32, fontWeight: 800, color: '#fff', letterSpacing: -0.5 }}>{getGreeting()}</h1>
      </div>

      {spotifyError && (
        <div style={{
          background: 'rgba(241, 94, 108, 0.1)',
          border: '1px solid rgba(241, 94, 108, 0.2)',
          borderRadius: 8,
          padding: '12px 16px',
          marginBottom: 24,
          color: 'var(--error)',
          fontSize: 14,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" style={{ flexShrink: 0 }}>
            <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zM7.25 4.5a.75.75 0 0 1 1.5 0v3.25a.75.75 0 0 1-1.5 0V4.5zM8 11a1 1 0 1 1 0-2 1 1 0 0 1 0 2z"/>
          </svg>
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
              className="hover-row"
              style={quickPickStyle}
            >
              <div style={{
                width: 48,
                height: 48,
                borderRadius: '4px 0 0 4px',
                background: 'var(--bg-surface)',
                overflow: 'hidden',
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                {item.image ? (
                  <img src={item.image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <svg width="18" height="18" viewBox="0 0 16 16" fill="var(--text-subdued)">
                    <path d="M6 2.984V8a1 1 0 1 0 0 2V2.984zm7-1.3v7.268A1.5 1.5 0 1 1 11.5 8V5l-4 .905V11.5A1.5 1.5 0 1 1 6 10.768V2.394l7-1.71z"/>
                  </svg>
                )}
              </div>
              <span style={{ fontSize: 13, fontWeight: 600, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', padding: '0 12px' }}>
                {item.name}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div>
          {[1, 2].map((i) => (
            <div key={i} style={{ marginBottom: 32 }}>
              <div className="skeleton" style={{ width: 200, height: 24, marginBottom: 16 }} />
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 16 }}>
                {[1, 2, 3, 4, 5, 6].map((j) => (
                  <div key={j}>
                    <div className="skeleton" style={{ width: '100%', paddingBottom: '100%', marginBottom: 12 }} />
                    <div className="skeleton" style={{ width: '80%', height: 14, marginBottom: 6 }} />
                    <div className="skeleton" style={{ width: '60%', height: 12 }} />
                  </div>
                ))}
              </div>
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
      {!loading && Object.keys(sections).length === 0 && playlists.length === 0 && !spotifyError && (
        <div style={{ textAlign: 'center', paddingTop: 64 }}>
          <svg width="64" height="64" viewBox="0 0 24 24" fill="var(--text-subdued)" style={{ marginBottom: 16 }}>
            <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/>
          </svg>
          <p style={{ fontSize: 20, fontWeight: 700, color: '#fff', marginBottom: 8 }}>Welcome to Spotishay</p>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>Search for music to start listening</p>
        </div>
      )}
    </div>
  )
}

const quickPickStyle = {
  display: 'flex',
  alignItems: 'center',
  background: 'rgba(255,255,255,0.07)',
  borderRadius: 6,
  overflow: 'hidden',
  cursor: 'pointer',
  transition: 'background 0.2s',
  height: 48,
}
