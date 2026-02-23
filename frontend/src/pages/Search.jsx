import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import SongList from '../components/SongList'
import Card from '../components/Card'
import { usePlayer } from '../context/PlayerContext'

const BROWSE_CATEGORIES = [
  { name: 'All', color: '#e13300' },
  { name: 'Rock', color: '#e91429' },
  { name: 'Pop', color: '#dc148c' },
  { name: 'Hip-Hop', color: '#ba5d07' },
  { name: 'Electronic', color: '#8400e7' },
  { name: 'Jazz', color: '#1e3264' },
  { name: 'Classical', color: '#477d95' },
  { name: 'R&B', color: '#503750' },
  { name: 'Country', color: '#b49bc8' },
  { name: 'Metal', color: '#af2896' },
  { name: 'Indie', color: '#148a08' },
  { name: 'Blues', color: '#0d73ec' },
  { name: 'Folk', color: '#e8115b' },
  { name: 'Punk', color: '#27856a' },
  { name: 'Chill', color: '#509bf5' },
  { name: 'Workout', color: '#777777' },
]

export default function Search() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [albums, setAlbums] = useState([])
  const [artists, setArtists] = useState([])
  const [searched, setSearched] = useState(false)
  const [tab, setTab] = useState('all')
  const debounceRef = useRef(null)
  const navigate = useNavigate()
  const { playSong } = usePlayer()

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (!query.trim()) {
      setResults([])
      setAlbums([])
      setArtists([])
      setSearched(false)
      return
    }
    debounceRef.current = setTimeout(async () => {
      const [songsRes, albumsRes, artistsRes] = await Promise.all([
        api.get(`/songs/search?q=${encodeURIComponent(query)}`),
        api.get('/songs/albums').catch(() => ({ data: [] })),
        api.get('/songs/artists').catch(() => ({ data: [] })),
      ])
      setResults(songsRes.data)
      const q = query.toLowerCase()
      setAlbums(albumsRes.data.filter((a) => a.name.toLowerCase().includes(q)))
      setArtists(artistsRes.data.filter((a) => a.name.toLowerCase().includes(q)))
      setSearched(true)
    }, 300)
    return () => clearTimeout(debounceRef.current)
  }, [query])

  const tabs = [
    { key: 'all', label: 'All' },
    { key: 'songs', label: 'Songs' },
    { key: 'artists', label: 'Artists' },
    { key: 'albums', label: 'Albums' },
  ]

  return (
    <div style={{ padding: '0 24px 24px', minHeight: '100%' }}>
      {/* Search input */}
      <div style={{ padding: '16px 0 24px' }}>
        <div style={{ position: 'relative', maxWidth: 400 }}>
          <svg
            width="16" height="16" viewBox="0 0 16 16" fill="#b3b3b3"
            style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)' }}
          >
            <path d="M7 1.75a5.25 5.25 0 1 0 0 10.5 5.25 5.25 0 0 0 0-10.5zM0 7a7 7 0 1 1 12.452 4.391l3.328 3.329a.75.75 0 1 1-1.06 1.06l-3.329-3.328A7 7 0 0 1 0 7z" />
          </svg>
          <input
            type="text"
            placeholder="What do you want to listen to?"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={inputStyle}
          />
        </div>
      </div>

      {!searched ? (
        /* Browse categories */
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 700, color: '#fff', marginBottom: 20 }}>Browse all</h2>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))',
            gap: 16,
          }}>
            {BROWSE_CATEGORIES.map((cat) => (
              <div
                key={cat.name}
                onClick={() => { setQuery(cat.name); }}
                style={{
                  background: cat.color,
                  borderRadius: 8,
                  padding: 16,
                  paddingBottom: 64,
                  cursor: 'pointer',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                <span style={{ fontSize: 18, fontWeight: 700, color: '#fff' }}>{cat.name}</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* Tabs */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                style={{
                  background: tab === t.key ? '#fff' : 'rgba(255,255,255,0.07)',
                  color: tab === t.key ? '#000' : '#fff',
                  border: 'none',
                  borderRadius: 16,
                  padding: '6px 16px',
                  fontSize: 13,
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Results */}
          {(tab === 'all' || tab === 'songs') && results.length > 0 && (
            <div style={{ marginBottom: 32 }}>
              {tab === 'all' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
                  {/* Top result */}
                  <div
                    style={topResultStyle}
                    onClick={() => playSong(results[0], results, 'Search')}
                    onMouseEnter={(e) => e.currentTarget.style.background = '#333'}
                    onMouseLeave={(e) => e.currentTarget.style.background = '#282828'}
                  >
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: 16 }}>
                      Top result
                    </div>
                    <div style={{
                      width: 92,
                      height: 92,
                      borderRadius: 4,
                      background: '#181818',
                      overflow: 'hidden',
                      marginBottom: 16,
                      boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
                    }}>
                      {results[0].cover_art ? (
                        <img src={results[0].cover_art} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#535353', fontSize: 32 }}>&#9835;</div>
                      )}
                    </div>
                    <div style={{ fontSize: 24, fontWeight: 700, color: '#fff', marginBottom: 4 }}>{results[0].title}</div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                      Song · {results[0].artist}
                    </div>
                  </div>

                  {/* Songs preview */}
                  <div>
                    <div style={{ fontSize: 18, fontWeight: 700, color: '#fff', marginBottom: 12 }}>Songs</div>
                    {results.slice(0, 4).map((song) => (
                      <div
                        key={song.id}
                        style={songPreviewRow}
                        onDoubleClick={() => playSong(song, results, 'Search')}
                        onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                      >
                        <div style={{ width: 40, height: 40, borderRadius: 4, background: '#282828', overflow: 'hidden', flexShrink: 0 }}>
                          {song.cover_art ? (
                            <img src={song.cover_art} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#535353' }}>&#9835;</div>
                          )}
                        </div>
                        <div style={{ flex: 1, overflow: 'hidden' }}>
                          <div style={{ color: '#fff', fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{song.title}</div>
                          <div style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{song.artist}</div>
                        </div>
                        <div style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                          {Math.floor(song.duration / 60)}:{(song.duration % 60).toString().padStart(2, '0')}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'songs' && <SongList songs={results} source="Search" />}
            </div>
          )}

          {(tab === 'all' || tab === 'artists') && artists.length > 0 && (
            <div style={{ marginBottom: 32 }}>
              <h3 style={{ fontSize: 18, fontWeight: 700, color: '#fff', marginBottom: 16 }}>Artists</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 16 }}>
                {artists.slice(0, tab === 'all' ? 6 : 20).map((artist) => (
                  <Card
                    key={artist.name}
                    title={artist.name}
                    subtitle={`${artist.song_count} songs`}
                    image={artist.cover_art}
                    roundImage
                    onClick={() => navigate(`/artist/${encodeURIComponent(artist.name)}`)}
                  />
                ))}
              </div>
            </div>
          )}

          {(tab === 'all' || tab === 'albums') && albums.length > 0 && (
            <div style={{ marginBottom: 32 }}>
              <h3 style={{ fontSize: 18, fontWeight: 700, color: '#fff', marginBottom: 16 }}>Albums</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 16 }}>
                {albums.slice(0, tab === 'all' ? 6 : 20).map((album) => (
                  <Card
                    key={album.name}
                    title={album.name}
                    subtitle={album.artist}
                    image={album.cover_art}
                    songs={album.songs}
                    onClick={() => navigate(`/album/${encodeURIComponent(album.name)}`)}
                  />
                ))}
              </div>
            </div>
          )}

          {searched && results.length === 0 && artists.length === 0 && albums.length === 0 && (
            <div style={{ textAlign: 'center', paddingTop: 48, color: 'var(--text-secondary)' }}>
              <p style={{ fontSize: 18, fontWeight: 600, color: '#fff', marginBottom: 8 }}>No results found for "{query}"</p>
              <p style={{ fontSize: 14 }}>Check your spelling or try different keywords</p>
            </div>
          )}
        </>
      )}
    </div>
  )
}

const inputStyle = {
  width: '100%',
  background: 'rgba(255,255,255,0.1)',
  border: 'none',
  borderRadius: 24,
  padding: '12px 16px 12px 44px',
  color: '#fff',
  fontSize: 14,
  outline: 'none',
}

const topResultStyle = {
  background: '#282828',
  borderRadius: 8,
  padding: 20,
  cursor: 'pointer',
  transition: 'background 0.2s',
}

const songPreviewRow = {
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  padding: '8px',
  borderRadius: 4,
  cursor: 'default',
  transition: 'background 0.15s',
}
