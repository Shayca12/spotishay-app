import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../services/api'
import SongList from '../components/SongList'
import { usePlayer } from '../context/PlayerContext'
import { useToast } from '../context/ToastContext'
import { extractColor } from '../utils/colorExtract'

export default function PlaylistPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { playSong } = usePlayer()
  const { showToast } = useToast()
  const [playlist, setPlaylist] = useState(null)
  const [allSongs, setAllSongs] = useState([])
  const [playlistSongs, setPlaylistSongs] = useState([])
  const [bgColor, setBgColor] = useState('#535353')
  const [editing, setEditing] = useState(false)
  const [editName, setEditName] = useState('')
  const [editDesc, setEditDesc] = useState('')
  const [searchFilter, setSearchFilter] = useState('')
  const [showSearch, setShowSearch] = useState(false)

  useEffect(() => {
    api.get(`/playlists/${id}`).then((res) => {
      setPlaylist(res.data)
      setEditName(res.data.name)
      setEditDesc(res.data.description || '')
    })
    api.get('/songs').then((res) => setAllSongs(res.data))
  }, [id])

  useEffect(() => {
    if (playlist && allSongs.length > 0) {
      const songs = playlist.songs
        .map((sid) => allSongs.find((s) => s.id === sid))
        .filter(Boolean)
      setPlaylistSongs(songs)
      // Extract color from first song's cover
      const firstCover = songs[0]?.cover_art
      if (firstCover) {
        extractColor(firstCover).then(setBgColor)
      }
    }
  }, [playlist, allSongs])

  const removeSong = async (songId) => {
    const res = await api.delete(`/playlists/${id}/songs/${songId}`)
    setPlaylist(res.data)
    showToast('Removed from playlist')
  }

  const handleSave = async () => {
    const res = await api.put(`/playlists/${id}`, { name: editName, description: editDesc })
    setPlaylist(res.data)
    setEditing(false)
    showToast('Playlist updated')
  }

  const handleDelete = async () => {
    await api.delete(`/playlists/${id}`)
    navigate('/')
    showToast('Playlist deleted')
  }

  const handlePlayAll = () => {
    if (playlistSongs.length > 0) {
      playSong(playlistSongs[0], playlistSongs, playlist.name)
    }
  }

  const filteredSongs = searchFilter
    ? playlistSongs.filter((s) =>
        s.title.toLowerCase().includes(searchFilter.toLowerCase()) ||
        s.artist.toLowerCase().includes(searchFilter.toLowerCase())
      )
    : playlistSongs

  const totalDuration = playlistSongs.reduce((sum, s) => sum + (s.duration || 0), 0)
  const formatTotal = () => {
    const h = Math.floor(totalDuration / 3600)
    const m = Math.floor((totalDuration % 3600) / 60)
    return h > 0 ? `${h} hr ${m} min` : `${m} min`
  }

  if (!playlist) {
    return (
      <div style={{ padding: 32 }}>
        <div className="skeleton" style={{ width: 200, height: 200, marginBottom: 16 }} />
        <div className="skeleton" style={{ width: 300, height: 32, marginBottom: 8 }} />
        <div className="skeleton" style={{ width: 200, height: 20 }} />
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100%' }}>
      {/* Header with gradient */}
      <div style={{
        background: `linear-gradient(180deg, ${bgColor}, ${bgColor}66 40%, transparent)`,
        padding: '64px 24px 24px',
      }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 24 }}>
          <div style={styles.cover}>
            {playlistSongs[0]?.cover_art ? (
              <img src={playlistSongs[0].cover_art} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <span style={{ fontSize: 64, color: '#535353' }}>&#9835;</span>
            )}
          </div>
          <div>
            <p style={{ color: '#fff', fontSize: 12, fontWeight: 600, textTransform: 'uppercase', marginBottom: 8 }}>
              Playlist
            </p>
            <h1
              style={{ color: '#fff', fontSize: 48, fontWeight: 800, marginBottom: 8, cursor: 'pointer', lineHeight: 1.1 }}
              onClick={() => setEditing(true)}
            >
              {playlist.name}
            </h1>
            {playlist.description && (
              <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: 14, marginBottom: 8 }}>{playlist.description}</p>
            )}
            <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: 14 }}>
              {playlistSongs.length} songs, {formatTotal()}
            </p>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        padding: '16px 24px',
      }}>
        <button onClick={handlePlayAll} style={styles.playBtn} disabled={playlistSongs.length === 0}>
          <svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor"><path d="M3 1.713a.7.7 0 0 1 1.05-.607l10.89 6.288a.7.7 0 0 1 0 1.212L4.05 14.894A.7.7 0 0 1 3 14.288V1.713z"/></svg>
        </button>
        <button
          onClick={() => setShowSearch(!showSearch)}
          style={{ ...styles.iconBtn, color: showSearch ? '#fff' : 'var(--text-secondary)' }}
          title="Search in playlist"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M7 1.75a5.25 5.25 0 1 0 0 10.5 5.25 5.25 0 0 0 0-10.5zM0 7a7 7 0 1 1 12.452 4.391l3.328 3.329a.75.75 0 1 1-1.06 1.06l-3.329-3.328A7 7 0 0 1 0 7z"/></svg>
        </button>
        <button
          onClick={handleDelete}
          style={styles.iconBtn}
          title="Delete playlist"
        >
          •••
        </button>
      </div>

      {/* Search filter */}
      {showSearch && (
        <div style={{ padding: '0 24px 8px' }}>
          <input
            type="text"
            placeholder="Find in playlist"
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            style={styles.filterInput}
            autoFocus
          />
        </div>
      )}

      {/* Tracks */}
      <div style={{ padding: '0 8px' }}>
        {playlistSongs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px 24px', color: 'var(--text-secondary)' }}>
            <p style={{ fontSize: 16, marginBottom: 8 }}>This playlist is empty</p>
            <p style={{ fontSize: 14 }}>Find songs to add from the home or search page.</p>
          </div>
        ) : (
          <SongList
            songs={filteredSongs}
            onRemove={removeSong}
            showDateAdded={false}
            source={playlist.name}
          />
        )}
      </div>

      {/* Edit modal */}
      {editing && (
        <div style={styles.overlay} onClick={() => setEditing(false)}>
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <h2 style={{ color: '#fff', fontSize: 20, fontWeight: 700 }}>Edit details</h2>
              <button onClick={() => setEditing(false)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: 20, cursor: 'pointer' }}>✕</button>
            </div>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              placeholder="Playlist name"
              style={styles.modalInput}
            />
            <textarea
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              placeholder="Add an optional description"
              style={{ ...styles.modalInput, height: 80, resize: 'none' }}
            />
            <button onClick={handleSave} style={styles.saveBtn}>Save</button>
          </div>
        </div>
      )}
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
    transition: 'transform 0.1s, background 0.15s',
    boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
  },
  iconBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-secondary)',
    fontSize: 20,
    cursor: 'pointer',
    padding: 8,
  },
  filterInput: {
    background: 'rgba(255,255,255,0.1)',
    border: 'none',
    borderRadius: 4,
    padding: '8px 12px',
    color: '#fff',
    fontSize: 13,
    outline: 'none',
    width: 200,
  },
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
    borderRadius: 8,
    padding: 32,
    width: 400,
    maxWidth: '90vw',
  },
  modalInput: {
    width: '100%',
    background: 'rgba(255,255,255,0.1)',
    border: '1px solid rgba(255,255,255,0.2)',
    borderRadius: 4,
    padding: '12px',
    color: '#fff',
    fontSize: 14,
    outline: 'none',
    marginBottom: 16,
    boxSizing: 'border-box',
  },
  saveBtn: {
    background: '#fff',
    color: '#000',
    border: 'none',
    borderRadius: 24,
    padding: '12px 32px',
    fontSize: 14,
    fontWeight: 700,
    cursor: 'pointer',
    float: 'right',
  },
}
