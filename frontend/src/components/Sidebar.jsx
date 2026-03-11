import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useLikes } from '../context/LikeContext'
import { useLibrary } from '../context/LibraryContext'
import AIPlaylistGenerator from './AIPlaylistGenerator'

export default function Sidebar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { playlists, createPlaylist: libCreatePlaylist } = useLibrary()
  const { likedCount } = useLikes()
  const [creating, setCreating] = useState(false)
  const [newName, setNewName] = useState('')
  const [filter, setFilter] = useState('all')
  const [sortBy, setSortBy] = useState('recents')
  const [collapsed, setCollapsed] = useState(false)
  const [showAI, setShowAI] = useState(false)

  const createPlaylist = async (e) => {
    e.preventDefault()
    if (!newName.trim()) return
    const pl = await libCreatePlaylist(newName.trim())
    setNewName('')
    setCreating(false)
    navigate(`/playlist/${pl.id}`)
  }

  const isActive = (path) => location.pathname === path

  const sortedPlaylists = [...playlists].sort((a, b) => {
    if (sortBy === 'alphabetical') return a.name.localeCompare(b.name)
    return 0
  })

  if (collapsed) {
    return (
      <div style={{
        width: 72,
        background: '#000',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        paddingTop: 16,
        gap: 4,
        flexShrink: 0,
      }}>
        <button onClick={() => setCollapsed(false)} style={iconNavBtn}>
          <span style={{ fontSize: 20 }}>&#9776;</span>
        </button>
        <Link to="/" style={{ ...iconNavBtn, color: isActive('/') ? '#fff' : '#b3b3b3' }}>
          <span style={{ fontSize: 20 }}>&#8962;</span>
        </Link>
        <Link to="/search" style={{ ...iconNavBtn, color: isActive('/search') ? '#fff' : '#b3b3b3' }}>
          <span style={{ fontSize: 18 }}>&#128269;</span>
        </Link>
      </div>
    )
  }

  return (
    <div style={styles.sidebar}>
      {/* Nav Section */}
      <div style={styles.navSection}>
        <Link to="/" style={{
          ...styles.navLink,
          color: isActive('/') ? '#fff' : '#b3b3b3',
        }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12.5 3.247a1 1 0 0 0-1 0L4 7.577V20h4.5v-6a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v6H20V7.577l-7.5-4.33zm-2-1.732a3 3 0 0 1 3 0l7.5 4.33a2 2 0 0 1 1 1.732V21a1 1 0 0 1-1 1h-6.5a1 1 0 0 1-1-1v-6h-3v6a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7.577a2 2 0 0 1 1-1.732l7.5-4.33z"/></svg>
          Home
        </Link>
        <Link to="/search" style={{
          ...styles.navLink,
          color: isActive('/search') ? '#fff' : '#b3b3b3',
        }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M10.533 1.279c-5.18 0-9.407 4.14-9.407 9.279s4.226 9.279 9.407 9.279c2.234 0 4.29-.77 5.907-2.058l4.353 4.353a1 1 0 1 0 1.414-1.414l-4.344-4.344a9.157 9.157 0 0 0 2.077-5.816c0-5.14-4.226-9.28-9.407-9.28zm-7.407 9.28c0-4.006 3.302-7.28 7.407-7.28s7.407 3.274 7.407 7.28-3.302 7.279-7.407 7.279-7.407-3.273-7.407-7.28z"/></svg>
          Search
        </Link>
      </div>

      {/* Library Section */}
      <div style={styles.librarySection}>
        <div style={styles.libraryHeader}>
          <button
            onClick={() => setCollapsed(true)}
            style={styles.libraryTitle}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M3 22a1 1 0 0 1-1-1V3a1 1 0 0 1 2 0v18a1 1 0 0 1-1 1zM15.5 2.134A1 1 0 0 0 14 3v18a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V6.464a1 1 0 0 0-.5-.866l-6-3.464zM16 4.732L20 7v13h-4V4.732zM7 3a1 1 0 0 0-2 0v18a1 1 0 1 0 2 0V3z"/></svg>
            <span style={{ fontSize: 14, fontWeight: 600 }}>Your Library</span>
          </button>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={() => setShowAI(true)} style={{ ...styles.plusBtn, color: 'var(--accent-green)' }} title="AI Playlist Generator">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M8 1a1 1 0 0 1 1 1v2.07A5.001 5.001 0 0 1 13 9a5 5 0 0 1-10 0 5.001 5.001 0 0 1 4-4.93V2a1 1 0 0 1 1-1zm0 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm0 1.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z"/></svg>
            </button>
            <button onClick={() => setCreating(!creating)} style={styles.plusBtn} title="Create playlist">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M15.25 8a.75.75 0 0 1-.75.75H8.75v5.75a.75.75 0 0 1-1.5 0V8.75H1.5a.75.75 0 0 1 0-1.5h5.75V1.5a.75.75 0 0 1 1.5 0v5.75h5.75a.75.75 0 0 1 .75.75z"/></svg>
            </button>
          </div>
        </div>

        {/* Filter chips */}
        <div style={styles.filterRow}>
          {['all', 'playlists', 'artists', 'albums'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              style={{
                ...styles.filterChip,
                background: filter === f ? '#fff' : 'rgba(255,255,255,0.07)',
                color: filter === f ? '#000' : '#fff',
              }}
            >
              {f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>

        {/* Sort row */}
        <div style={styles.sortRow}>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            style={styles.sortSelect}
          >
            <option value="recents">Recents</option>
            <option value="alphabetical">Alphabetical</option>
          </select>
        </div>

        {/* Create playlist form */}
        {creating && (
          <form onSubmit={createPlaylist} style={styles.createForm}>
            <input
              type="text"
              placeholder="Playlist name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              style={styles.createInput}
              autoFocus
            />
          </form>
        )}

        {/* Liked Songs shortcut */}
        {(filter === 'all' || filter === 'playlists') && (
          <Link to="/liked" style={{
            ...styles.listItem,
            background: isActive('/liked') ? 'rgba(255,255,255,0.1)' : 'transparent',
          }}>
            <div style={styles.likedThumb}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="#fff"><path d="M15.724 4.22A4.313 4.313 0 0 0 12.192.814a4.269 4.269 0 0 0-3.622 1.13.837.837 0 0 1-1.14 0 4.272 4.272 0 0 0-6.21 5.855l5.916 7.05a1.128 1.128 0 0 0 1.727 0l5.916-7.05a4.228 4.228 0 0 0 .945-3.577z"/></svg>
            </div>
            <div style={styles.listItemText}>
              <div style={{ color: '#fff', fontSize: 14, fontWeight: 500 }}>Liked Songs</div>
              <div style={{ color: '#b3b3b3', fontSize: 12 }}>Playlist · {likedCount} songs</div>
            </div>
          </Link>
        )}

        {/* Playlists */}
        <div style={styles.playlistList}>
          {(filter === 'all' || filter === 'playlists') && sortedPlaylists.map((pl) => (
            <Link
              key={pl.id}
              to={`/playlist/${pl.id}`}
              style={{
                ...styles.listItem,
                background: location.pathname === `/playlist/${pl.id}` ? 'rgba(255,255,255,0.1)' : 'transparent',
              }}
            >
              <div style={styles.playlistThumb}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="var(--text-subdued)"><path d="M6 2.984V8a1 1 0 1 0 0 2V2.984zm7-1.3v7.268A1.5 1.5 0 1 1 11.5 8V5l-4 .905V11.5A1.5 1.5 0 1 1 6 10.768V2.394l7-1.71z"/></svg>
              </div>
              <div style={styles.listItemText}>
                <div style={{ color: '#fff', fontSize: 14, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{pl.name}</div>
                <div style={{ color: '#b3b3b3', fontSize: 12 }}>Playlist · {pl.song_count || pl.songs?.length || 0} songs</div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {showAI && <AIPlaylistGenerator onClose={() => setShowAI(false)} />}
    </div>
  )
}

const iconNavBtn = {
  width: 48,
  height: 48,
  borderRadius: 8,
  background: 'none',
  border: 'none',
  color: '#b3b3b3',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  textDecoration: 'none',
}

const styles = {
  sidebar: {
    width: 280,
    flexShrink: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
    padding: 8,
    height: '100%',
    overflow: 'hidden',
  },
  navSection: {
    background: '#121212',
    borderRadius: 8,
    padding: '12px 16px',
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
  },
  navLink: {
    textDecoration: 'none',
    padding: '8px 4px',
    fontSize: 14,
    fontWeight: 600,
    display: 'flex',
    alignItems: 'center',
    gap: 16,
    transition: 'color 0.15s',
  },
  librarySection: {
    background: '#121212',
    borderRadius: 8,
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    padding: '12px 0',
  },
  libraryHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 16px 8px',
  },
  libraryTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    background: 'none',
    border: 'none',
    color: '#b3b3b3',
    cursor: 'pointer',
    padding: 0,
  },
  plusBtn: {
    background: 'none',
    border: 'none',
    color: '#b3b3b3',
    cursor: 'pointer',
    padding: 4,
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterRow: {
    display: 'flex',
    gap: 8,
    padding: '0 16px 8px',
    flexWrap: 'nowrap',
    overflow: 'auto',
  },
  filterChip: {
    border: 'none',
    borderRadius: 16,
    padding: '6px 14px',
    fontSize: 12,
    fontWeight: 500,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'all 0.15s',
  },
  sortRow: {
    padding: '0 16px 8px',
  },
  sortSelect: {
    background: 'transparent',
    border: 'none',
    color: '#b3b3b3',
    fontSize: 12,
    cursor: 'pointer',
    outline: 'none',
  },
  createForm: {
    padding: '0 16px 8px',
  },
  createInput: {
    width: '100%',
    background: 'rgba(255,255,255,0.1)',
    border: 'none',
    borderRadius: 4,
    padding: '8px 10px',
    color: '#fff',
    fontSize: 13,
    outline: 'none',
  },
  playlistList: {
    flex: 1,
    overflow: 'auto',
    padding: '0 8px',
  },
  listItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: '8px 8px',
    borderRadius: 6,
    textDecoration: 'none',
    transition: 'background 0.15s',
    cursor: 'pointer',
  },
  listItemText: {
    overflow: 'hidden',
    flex: 1,
  },
  likedThumb: {
    width: 48,
    height: 48,
    borderRadius: 4,
    background: 'linear-gradient(135deg, #450af5, #c4efd9)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  playlistThumb: {
    width: 48,
    height: 48,
    borderRadius: 4,
    background: '#282828',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
}
