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
            <span style={{ fontSize: 64, color: '#535353' }}>&#9835;</span>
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
