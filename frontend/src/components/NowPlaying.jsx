import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePlayer } from '../context/PlayerContext'
import { extractColor } from '../utils/colorExtract'

export default function NowPlaying() {
  const { currentSong } = usePlayer()
  const navigate = useNavigate()
  const [bgColor, setBgColor] = useState('#535353')

  useEffect(() => {
    if (currentSong?.cover_art) {
      extractColor(currentSong.cover_art).then(setBgColor)
    } else {
      setBgColor('#535353')
    }
  }, [currentSong?.cover_art])

  if (!currentSong) {
    return (
      <div style={styles.panel}>
        <div style={{ color: 'var(--text-secondary)', textAlign: 'center', paddingTop: 64, fontSize: 14 }}>
          No song playing
        </div>
      </div>
    )
  }

  return (
    <div style={{ ...styles.panel, background: `linear-gradient(180deg, ${bgColor}44, #121212 60%)` }}>
      <div style={styles.artContainer}>
        {currentSong.cover_art ? (
          <img src={currentSong.cover_art} alt="" style={styles.art} />
        ) : (
          <div style={styles.artPlaceholder}>
            <svg width="64" height="64" viewBox="0 0 16 16" fill="var(--text-subdued)">
              <path d="M6 2.984V8a1 1 0 1 0 0 2V2.984zm7-1.3v7.268A1.5 1.5 0 1 1 11.5 8V5l-4 .905V11.5A1.5 1.5 0 1 1 6 10.768V2.394l7-1.71z"/>
            </svg>
          </div>
        )}
      </div>
      <div style={styles.info}>
        <div style={styles.title}>{currentSong.title}</div>
        <div
          style={styles.artist}
          onClick={() => currentSong.artist_id && navigate(`/artist/${currentSong.artist_id}`)}
        >
          {currentSong.artist}
        </div>
      </div>
    </div>
  )
}

const styles = {
  panel: {
    width: 320,
    borderRadius: 8,
    padding: 24,
    overflow: 'auto',
    height: '100%',
  },
  artContainer: {
    width: '100%',
    aspectRatio: '1/1',
    borderRadius: 8,
    overflow: 'hidden',
    boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
    marginBottom: 24,
  },
  art: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    display: 'block',
  },
  artPlaceholder: {
    width: '100%',
    height: '100%',
    background: '#282828',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    textAlign: 'left',
  },
  title: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 700,
    marginBottom: 4,
  },
  artist: {
    color: 'var(--text-secondary)',
    fontSize: 14,
    cursor: 'pointer',
  },
}
