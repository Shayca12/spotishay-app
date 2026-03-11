import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePlayer } from '../context/PlayerContext'
import { useToast } from '../context/ToastContext'
import ContextMenu from './ContextMenu'
import api from '../services/api'

export default function SongList({ songs, showAlbum = true, showDateAdded = false, onRemove, source = '' }) {
  const { playSong, currentSong, isPlaying, addToQueue } = usePlayer()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [playlists, setPlaylists] = useState([])
  const [likedIds, setLikedIds] = useState(new Set())
  const [hoverIdx, setHoverIdx] = useState(-1)
  const [contextMenu, setContextMenu] = useState(null)
  const [sortKey, setSortKey] = useState(null)
  const [sortDir, setSortDir] = useState('asc')

  useEffect(() => {
    api.get('/playlists').then((res) => setPlaylists(res.data)).catch(() => {})
    api.get('/songs/liked/ids').then((res) => setLikedIds(new Set(res.data))).catch(() => {})
  }, [])

  const toggleLike = async (song) => {
    if (likedIds.has(song.id)) {
      await api.delete(`/songs/${song.id}/like`)
      setLikedIds((s) => { const n = new Set(s); n.delete(song.id); return n })
      showToast('Removed from Liked Songs')
    } else {
      await api.post(`/songs/${song.id}/like`, { track_data: song })
      setLikedIds((s) => new Set(s).add(song.id))
      showToast('Added to Liked Songs')
    }
  }

  const addToPlaylist = async (playlistId, song, playlistName) => {
    await api.post(`/playlists/${playlistId}/songs`, { track_data: song })
    showToast(`Added to ${playlistName}`)
  }

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
  }

  const formatDuration = (seconds) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  let sortedSongs = [...songs]
  if (sortKey) {
    sortedSongs.sort((a, b) => {
      const av = a[sortKey] || ''
      const bv = b[sortKey] || ''
      const cmp = typeof av === 'number' ? av - bv : String(av).localeCompare(String(bv))
      return sortDir === 'asc' ? cmp : -cmp
    })
  }

  const handleContextMenu = (e, song) => {
    e.preventDefault()
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      song,
    })
  }

  const getContextItems = (song) => [
    {
      icon: '&#43;',
      label: 'Add to Playlist',
      submenu: playlists.map((pl) => ({
        label: pl.name,
        onClick: () => addToPlaylist(pl.id, song, pl.name),
      })),
    },
    {
      icon: likedIds.has(song.id) ? '&#10084;' : '&#9825;',
      label: likedIds.has(song.id) ? 'Remove from Liked Songs' : 'Save to Liked Songs',
      onClick: () => toggleLike(song),
    },
    {
      icon: '&#9654;',
      label: 'Add to Queue',
      onClick: () => { addToQueue(song); showToast('Added to Queue') },
    },
    { divider: true },
    {
      icon: '&#128100;',
      label: 'Go to Artist',
      onClick: () => song.artist_id && navigate(`/artist/${song.artist_id}`),
    },
    {
      icon: '&#128191;',
      label: 'Go to Album',
      onClick: () => song.album_id && navigate(`/album/${song.album_id}`),
    },
    ...(onRemove ? [
      { divider: true },
      {
        icon: '&#128465;',
        label: 'Remove from this Playlist',
        onClick: () => onRemove(song.id),
        danger: true,
      },
    ] : []),
  ]

  const SortArrow = ({ field }) => {
    if (sortKey !== field) return null
    return <span style={{ fontSize: 10, marginLeft: 4 }}>{sortDir === 'asc' ? '▲' : '▼'}</span>
  }

  return (
    <div>
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        padding: '8px 16px',
        borderBottom: '1px solid rgba(255,255,255,0.1)',
        marginBottom: 4,
        position: 'sticky',
        top: 0,
        zIndex: 2,
      }}>
        <div style={{ ...headerCell, width: 40 }} onClick={() => handleSort('index')}>
          #<SortArrow field="index" />
        </div>
        <div style={{ ...headerCell, flex: 1 }} onClick={() => handleSort('title')}>
          Title<SortArrow field="title" />
        </div>
        {showAlbum && (
          <div style={{ ...headerCell, width: 200 }} onClick={() => handleSort('album')}>
            Album<SortArrow field="album" />
          </div>
        )}
        {showDateAdded && (
          <div style={{ ...headerCell, width: 140 }}>Date added</div>
        )}
        <div style={{ width: 32 }}></div>
        <div style={{ ...headerCell, width: 60, textAlign: 'right' }} onClick={() => handleSort('duration')}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8z"/><path d="M8 3.25a.75.75 0 0 1 .75.75v3.25H11a.75.75 0 0 1 0 1.5H7.25V4A.75.75 0 0 1 8 3.25z"/></svg>
          <SortArrow field="duration" />
        </div>
        <div style={{ width: 36 }}></div>
      </div>

      {/* Rows */}
      {sortedSongs.map((song, index) => {
        const isCurrent = currentSong?.id === song.id
        const isHover = hoverIdx === index
        const isLiked = likedIds.has(song.id)

        return (
          <div
            key={song.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '6px 16px',
              borderRadius: 4,
              background: isCurrent ? 'rgba(255,255,255,0.1)' : isHover ? 'rgba(255,255,255,0.05)' : 'transparent',
              transition: 'background 0.1s',
              cursor: 'default',
              height: 56,
            }}
            onMouseEnter={() => setHoverIdx(index)}
            onMouseLeave={() => setHoverIdx(-1)}
            onDoubleClick={() => playSong(song, songs, source)}
            onContextMenu={(e) => handleContextMenu(e, song)}
          >
            {/* Number / Play / Equalizer */}
            <div style={{ width: 40, display: 'flex', justifyContent: 'center' }}>
              {isCurrent && isPlaying && !isHover ? (
                <div className="eq-bars"><span /><span /><span /></div>
              ) : isHover ? (
                <button
                  onClick={() => playSong(song, songs, source)}
                  style={{ background: 'none', border: 'none', color: '#fff', fontSize: 14, cursor: 'pointer', padding: 0 }}
                >
                  &#9654;
                </button>
              ) : (
                <span style={{ color: isCurrent ? 'var(--accent-green)' : 'var(--text-secondary)', fontSize: 14 }}>
                  {index + 1}
                </span>
              )}
            </div>

            {/* Title + Artist */}
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 12, overflow: 'hidden', minWidth: 0 }}>
              <div style={{
                width: 40,
                height: 40,
                borderRadius: 4,
                background: '#282828',
                flexShrink: 0,
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                {song.cover_art ? (
                  <img src={song.cover_art} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <span style={{ color: '#535353', fontSize: 16 }}>&#9835;</span>
                )}
              </div>
              <div style={{ overflow: 'hidden', minWidth: 0 }}>
                <div style={{
                  color: isCurrent ? 'var(--accent-green)' : '#fff',
                  fontSize: 14,
                  fontWeight: 500,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}>
                  {song.title}
                </div>
                <div
                  style={{
                    color: 'var(--text-secondary)',
                    fontSize: 12,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    cursor: 'pointer',
                  }}
                  onClick={(e) => { e.stopPropagation(); song.artist_id && navigate(`/artist/${song.artist_id}`) }}
                >
                  {song.artist}
                </div>
              </div>
            </div>

            {/* Album */}
            {showAlbum && (
              <div
                style={{
                  width: 200,
                  color: 'var(--text-secondary)',
                  fontSize: 13,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  cursor: 'pointer',
                }}
                onClick={() => song.album_id && navigate(`/album/${song.album_id}`)}
              >
                {song.album}
              </div>
            )}

            {/* Date added */}
            {showDateAdded && (
              <div style={{ width: 140, color: 'var(--text-secondary)', fontSize: 13 }}>
                {song.liked_at ? new Date(song.liked_at).toLocaleDateString() : ''}
              </div>
            )}

            {/* Like button */}
            <div style={{ width: 32, display: 'flex', justifyContent: 'center' }}>
              {(isHover || isLiked) && (
                <button
                  onClick={(e) => { e.stopPropagation(); toggleLike(song) }}
                  className={isLiked ? 'heart-animate' : ''}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: isLiked ? 'var(--accent-green)' : 'var(--text-secondary)',
                    fontSize: 16,
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  {isLiked ? '♥' : '♡'}
                </button>
              )}
            </div>

            {/* Duration */}
            <div style={{ width: 60, textAlign: 'right', color: 'var(--text-secondary)', fontSize: 13 }}>
              {formatDuration(song.duration)}
            </div>

            {/* Three-dot menu */}
            <div style={{ width: 36, display: 'flex', justifyContent: 'center' }}>
              {isHover && (
                <button
                  onClick={(e) => { e.stopPropagation(); handleContextMenu(e, song) }}
                  style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: 16, cursor: 'pointer', padding: 0 }}
                >
                  &#8226;&#8226;&#8226;
                </button>
              )}
            </div>
          </div>
        )
      })}

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          items={getContextItems(contextMenu.song)}
          onClose={() => setContextMenu(null)}
        />
      )}
    </div>
  )
}

const headerCell = {
  color: 'var(--text-secondary)',
  fontSize: 12,
  fontWeight: 500,
  textTransform: 'uppercase',
  letterSpacing: 0.5,
  cursor: 'pointer',
  userSelect: 'none',
  display: 'flex',
  alignItems: 'center',
}
