import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import Card from '../components/Card'
import CardRow from '../components/CardRow'
import { usePlayer } from '../context/PlayerContext'
import { useToast } from '../context/ToastContext'

export default function Home() {
  const [songs, setSongs] = useState([])
  const [playlists, setPlaylists] = useState([])
  const [albums, setAlbums] = useState([])
  const [artists, setArtists] = useState([])
  const [scanning, setScanning] = useState(false)
  const [scanResult, setScanResult] = useState(null)
  const { playSong } = usePlayer()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const fetchAll = () => {
    api.get('/songs').then((res) => setSongs(res.data))
    api.get('/playlists').then((res) => setPlaylists(res.data))
    api.get('/songs/albums').then((res) => setAlbums(res.data)).catch(() => {})
    api.get('/songs/artists').then((res) => setArtists(res.data)).catch(() => {})
  }

  useEffect(() => { fetchAll() }, [])

  const handleScan = async () => {
    setScanning(true)
    setScanResult(null)
    try {
      const res = await api.post('/songs/scan')
      setScanResult(res.data)
      showToast(`Scan complete: ${res.data.added} added, ${res.data.skipped} skipped`)
      fetchAll()
    } finally {
      setScanning(false)
    }
  }

  const getGreeting = () => {
    const h = new Date().getHours()
    if (h < 12) return 'Good morning'
    if (h < 18) return 'Good afternoon'
    return 'Good evening'
  }

  // Quick picks from playlists and albums
  const quickPicks = [
    ...playlists.slice(0, 4).map((pl) => ({
      id: `pl-${pl.id}`,
      name: pl.name,
      image: null,
      path: `/playlist/${pl.id}`,
    })),
    ...albums.slice(0, 4).map((a) => ({
      id: `al-${a.name}`,
      name: a.name,
      image: a.cover_art,
      path: `/album/${encodeURIComponent(a.name)}`,
    })),
  ].slice(0, 8)

  return (
    <div style={{ padding: '0 24px 24px', minHeight: '100%' }}>
      {/* Greeting + Scan */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '16px 0 24px',
      }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, color: '#fff' }}>{getGreeting()}</h1>
        <button onClick={handleScan} disabled={scanning} style={scanBtnStyle}>
          {scanning ? 'Scanning...' : '+ Scan Music Folder'}
        </button>
      </div>

      {scanResult && (
        <div style={{
          background: 'rgba(29, 185, 84, 0.1)',
          border: '1px solid rgba(29, 185, 84, 0.2)',
          borderRadius: 8,
          padding: '10px 16px',
          marginBottom: 24,
          color: 'var(--accent-green)',
          fontSize: 14,
        }}>
          Added {scanResult.added} song(s), skipped {scanResult.skipped}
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

      {/* Song rows */}
      {songs.length === 0 ? (
        <div style={{ textAlign: 'center', paddingTop: 64, color: 'var(--text-secondary)' }}>
          <p style={{ fontSize: 20, fontWeight: 600, color: '#fff', marginBottom: 8 }}>Your library is empty</p>
          <p style={{ fontSize: 14 }}>Drop MP3 files into <code style={{ background: '#282828', padding: '2px 6px', borderRadius: 4 }}>backend/music/</code> and click "Scan Music Folder"</p>
        </div>
      ) : (
        <>
          {albums.length > 0 && (
            <CardRow title="Albums">
              {albums.slice(0, 6).map((album) => (
                <Card
                  key={album.name}
                  title={album.name}
                  subtitle={album.artist}
                  image={album.cover_art}
                  songs={album.songs}
                  onClick={() => navigate(`/album/${encodeURIComponent(album.name)}`)}
                />
              ))}
            </CardRow>
          )}

          {artists.length > 0 && (
            <CardRow title="Artists">
              {artists.slice(0, 6).map((artist) => (
                <Card
                  key={artist.name}
                  title={artist.name}
                  subtitle={`${artist.song_count} songs`}
                  image={artist.cover_art}
                  roundImage
                  onClick={() => navigate(`/artist/${encodeURIComponent(artist.name)}`)}
                />
              ))}
            </CardRow>
          )}

          {playlists.length > 0 && (
            <CardRow title="Your Playlists">
              {playlists.map((pl) => (
                <Card
                  key={pl.id}
                  title={pl.name}
                  subtitle={`${pl.songs?.length || 0} songs`}
                  onClick={() => navigate(`/playlist/${pl.id}`)}
                />
              ))}
            </CardRow>
          )}

          <CardRow title="All Songs">
            {songs.slice(0, 6).map((song) => (
              <Card
                key={song.id}
                title={song.title}
                subtitle={song.artist}
                image={song.cover_art}
                songs={[song]}
                onClick={() => playSong(song, songs, 'All Songs')}
              />
            ))}
          </CardRow>
        </>
      )}
    </div>
  )
}

const scanBtnStyle = {
  background: 'rgba(255,255,255,0.07)',
  color: '#fff',
  border: 'none',
  borderRadius: 24,
  padding: '10px 24px',
  fontSize: 13,
  fontWeight: 600,
  cursor: 'pointer',
  transition: 'background 0.15s',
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
