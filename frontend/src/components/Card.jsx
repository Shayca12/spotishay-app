import { useState } from 'react'
import { usePlayer } from '../context/PlayerContext'

export default function Card({ title, subtitle, image, onClick, songs, roundImage }) {
  const [hover, setHover] = useState(false)
  const { playSong } = usePlayer()

  const handlePlay = (e) => {
    e.stopPropagation()
    if (songs && songs.length > 0) {
      playSong(songs[0], songs, title)
    }
  }

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        background: hover ? 'var(--bg-card-hover)' : 'var(--bg-card)',
        borderRadius: 8,
        padding: 16,
        cursor: 'pointer',
        transition: 'background 0.2s',
        minWidth: 0,
      }}
    >
      <div style={{ position: 'relative', marginBottom: 16 }}>
        <div style={{
          width: '100%',
          paddingBottom: '100%',
          borderRadius: roundImage ? '50%' : 6,
          background: '#282828',
          position: 'relative',
          overflow: 'hidden',
          boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
        }}>
          {image ? (
            <img
              src={image}
              alt={title}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              }}
            />
          ) : (
            <div style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <svg width="40" height="40" viewBox="0 0 16 16" fill="var(--text-subdued)">
                <path d="M6 2.984V8a1 1 0 1 0 0 2V2.984zm7-1.3v7.268A1.5 1.5 0 1 1 11.5 8V5l-4 .905V11.5A1.5 1.5 0 1 1 6 10.768V2.394l7-1.71z"/>
              </svg>
            </div>
          )}
        </div>
        {songs && songs.length > 0 && (
          <button
            onClick={handlePlay}
            style={{
              position: 'absolute',
              bottom: 8,
              right: 8,
              width: 48,
              height: 48,
              borderRadius: '50%',
              background: '#1db954',
              border: 'none',
              color: '#000',
              fontSize: 20,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
              opacity: hover ? 1 : 0,
              transform: hover ? 'translateY(0)' : 'translateY(8px)',
              transition: 'all 0.2s ease',
            }}
          >
            &#9654;
          </button>
        )}
      </div>
      <div style={{
        fontSize: 14,
        fontWeight: 700,
        color: '#fff',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        marginBottom: 4,
      }}>
        {title}
      </div>
      {subtitle && (
        <div style={{
          fontSize: 12,
          color: 'var(--text-secondary)',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          lineHeight: 1.4,
        }}>
          {subtitle}
        </div>
      )}
    </div>
  )
}
