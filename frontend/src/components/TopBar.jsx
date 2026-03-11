import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function TopBar({ scrollRef }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [opacity, setOpacity] = useState(0)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropRef = useRef(null)

  useEffect(() => {
    const el = scrollRef?.current
    if (!el) return
    const handler = () => {
      const op = Math.min(el.scrollTop / 200, 1)
      setOpacity(op)
    }
    el.addEventListener('scroll', handler)
    return () => el.removeEventListener('scroll', handler)
  }, [scrollRef])

  useEffect(() => {
    const handler = (e) => {
      if (dropRef.current && !dropRef.current.contains(e.target)) setDropdownOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <div style={{
      position: 'sticky',
      top: 0,
      zIndex: 100,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '12px 24px',
      background: `rgba(18, 18, 18, ${opacity})`,
      backdropFilter: opacity > 0 ? 'blur(10px)' : 'none',
      transition: 'background 0.2s',
    }}>
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={() => navigate(-1)} style={navBtnStyle} title="Go back">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <path d="M11.03 3.47a.75.75 0 0 1 0 1.06L7.56 8l3.47 3.47a.75.75 0 1 1-1.06 1.06L5.44 8l4.53-4.53a.75.75 0 0 1 1.06 0z"/>
          </svg>
        </button>
        <button onClick={() => navigate(1)} style={navBtnStyle} title="Go forward">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <path d="M4.97 3.47a.75.75 0 0 0 0 1.06L8.44 8l-3.47 3.47a.75.75 0 1 0 1.06 1.06L10.56 8 6.03 3.47a.75.75 0 0 0-1.06 0z"/>
          </svg>
        </button>
      </div>
      <div style={{ position: 'relative' }} ref={dropRef}>
        <button
          onClick={() => setDropdownOpen(!dropdownOpen)}
          style={{
            ...userBtnStyle,
            background: dropdownOpen ? '#333' : 'rgba(0,0,0,0.7)',
          }}
        >
          {user?.avatar_url ? (
            <img src={user.avatar_url} alt="" style={avatarStyle} />
          ) : (
            <div style={avatarFallbackStyle}>
              {user?.display_name?.[0]?.toUpperCase() || 'U'}
            </div>
          )}
          <span style={{ fontSize: 13, fontWeight: 600, maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {user?.display_name}
          </span>
          <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" style={{
            transition: 'transform 0.2s',
            transform: dropdownOpen ? 'rotate(180deg)' : 'rotate(0)',
          }}>
            <path d="M3.47 5.97a.75.75 0 0 1 1.06 0L8 9.44l3.47-3.47a.75.75 0 1 1 1.06 1.06L8 11.56 3.47 7.03a.75.75 0 0 1 0-1.06z"/>
          </svg>
        </button>
        {dropdownOpen && (
          <div style={dropdownStyle}>
            <button
              onClick={() => { navigate('/profile'); setDropdownOpen(false) }}
              className="menu-item"
              style={menuItemStyle}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <path d="M8 0a4 4 0 1 1 0 8A4 4 0 0 1 8 0zm0 10c4.42 0 8 1.79 8 4v2H0v-2c0-2.21 3.58-4 8-4z"/>
              </svg>
              Profile
            </button>
            <div style={{ height: 1, background: 'rgba(255,255,255,0.1)', margin: '4px 0' }} />
            <button
              onClick={() => { logout(); setDropdownOpen(false) }}
              className="menu-item"
              style={menuItemStyle}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <path d="M2 3a1 1 0 0 1 1-1h5a1 1 0 1 1 0 2H4v8h4a1 1 0 1 1 0 2H3a1 1 0 0 1-1-1V3zm9.293 1.293a1 1 0 0 1 1.414 0l2.5 2.5a1 1 0 0 1 0 1.414l-2.5 2.5a1 1 0 0 1-1.414-1.414L12.586 8H7a1 1 0 1 1 0-2h5.586l-1.293-1.293a1 1 0 0 1 0-1.414z"/>
              </svg>
              Log out
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

const navBtnStyle = {
  width: 32,
  height: 32,
  borderRadius: '50%',
  background: 'rgba(0,0,0,0.7)',
  border: 'none',
  color: '#fff',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  transition: 'background 0.15s',
}

const userBtnStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  border: 'none',
  borderRadius: 24,
  padding: '4px 12px 4px 4px',
  cursor: 'pointer',
  color: '#fff',
  transition: 'background 0.15s',
}

const avatarStyle = {
  width: 28,
  height: 28,
  borderRadius: '50%',
  objectFit: 'cover',
}

const avatarFallbackStyle = {
  width: 28,
  height: 28,
  borderRadius: '50%',
  background: 'var(--bg-highlight)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: 13,
  fontWeight: 600,
}

const dropdownStyle = {
  position: 'absolute',
  right: 0,
  top: 'calc(100% + 8px)',
  background: 'var(--bg-surface)',
  borderRadius: 8,
  padding: 4,
  minWidth: 180,
  boxShadow: 'var(--shadow-lg)',
  animation: 'fadeIn 0.15s ease',
}

const menuItemStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  width: '100%',
  padding: '10px 12px',
  color: 'var(--text-secondary)',
  fontSize: 13,
  fontWeight: 500,
  cursor: 'pointer',
  borderRadius: 4,
  background: 'none',
  border: 'none',
  textAlign: 'left',
  transition: 'color 0.15s',
}
