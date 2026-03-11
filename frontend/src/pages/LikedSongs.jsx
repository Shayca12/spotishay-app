import { useEffect } from 'react'
import SongList from '../components/SongList'
import { usePlayer } from '../context/PlayerContext'
import { useLikes } from '../context/LikeContext'

export default function LikedSongs() {
  const { likedSongs: songs, fetchLikedSongs } = useLikes()
  const { playSong } = usePlayer()

  useEffect(() => {
    fetchLikedSongs()
  }, [fetchLikedSongs])

  const handlePlayAll = () => {
    if (songs.length > 0) {
      playSong(songs[0], songs, 'Liked Songs')
    }
  }

  const totalDuration = songs.reduce((sum, s) => sum + (s.duration || 0), 0)
  const formatTotal = () => {
    const h = Math.floor(totalDuration / 3600)
    const m = Math.floor((totalDuration % 3600) / 60)
    return h > 0 ? `${h} hr ${m} min` : `${m} min`
  }

  return (
    <div style={{ minHeight: '100%' }}>
      {/* Purple gradient header */}
      <div style={{
        background: 'linear-gradient(180deg, #543388, #33175a 40%, transparent)',
        padding: '64px 24px 24px',
      }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 24 }}>
          <div style={styles.cover}>
            <svg width="40" height="40" viewBox="0 0 16 16" fill="#fff">
              <path d="M15.724 4.22A4.313 4.313 0 0 0 12.192.814a4.269 4.269 0 0 0-3.622 1.13.837.837 0 0 1-1.14 0 4.272 4.272 0 0 0-6.21 5.855l5.916 7.05a1.128 1.128 0 0 0 1.727 0l5.916-7.05a4.228 4.228 0 0 0 .945-3.577z" />
            </svg>
          </div>
          <div>
            <p style={{ color: '#fff', fontSize: 12, fontWeight: 600, textTransform: 'uppercase', marginBottom: 8 }}>
              Playlist
            </p>
            <h1 style={{ color: '#fff', fontSize: 48, fontWeight: 800, marginBottom: 8, lineHeight: 1.1 }}>
              Liked Songs
            </h1>
            <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: 14 }}>
              {songs.length} songs, {formatTotal()}
            </p>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px 24px' }}>
        <button onClick={handlePlayAll} style={styles.playBtn} disabled={songs.length === 0}>
          <svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor"><path d="M3 1.713a.7.7 0 0 1 1.05-.607l10.89 6.288a.7.7 0 0 1 0 1.212L4.05 14.894A.7.7 0 0 1 3 14.288V1.713z"/></svg>
        </button>
      </div>

      {/* Track list */}
      <div style={{ padding: '0 8px' }}>
        {songs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '64px 24px' }}>
            <svg width="48" height="48" viewBox="0 0 16 16" fill="var(--text-subdued)" style={{ marginBottom: 16 }}>
              <path d="M15.724 4.22A4.313 4.313 0 0 0 12.192.814a4.269 4.269 0 0 0-3.622 1.13.837.837 0 0 1-1.14 0 4.272 4.272 0 0 0-6.21 5.855l5.916 7.05a1.128 1.128 0 0 0 1.727 0l5.916-7.05a4.228 4.228 0 0 0 .945-3.577z" />
            </svg>
            <p style={{ fontSize: 18, fontWeight: 700, color: '#fff', marginBottom: 8 }}>Songs you like will appear here</p>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>Save songs by tapping the heart icon.</p>
          </div>
        ) : (
          <SongList songs={songs} showDateAdded source="Liked Songs" />
        )}
      </div>
    </div>
  )
}

const styles = {
  cover: {
    width: 220,
    height: 220,
    borderRadius: 6,
    background: 'linear-gradient(135deg, #450af5, #c4efd9)',
    flexShrink: 0,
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
