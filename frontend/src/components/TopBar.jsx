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
        <button
          onClick={() => navigate(-1)}
          style={navBtnStyle}
          title="Go back"
        >
          &#9664;
        </button>
        <button
          onClick={() => navigate(1)}
          style={navBtnStyle}
          title="Go forward"
        >
          &#9654;
        </button>
      </div>
      <div style={{ position: 'relative' }} ref={dropRef}>
        <button
          onClick={() => setDropdownOpen(!dropdownOpen)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: 'rgba(0,0,0,0.7)',
            border: 'none',
            borderRadius: 24,
            padding: '4px 12px 4px 4px',
            cursor: 'pointer',
            color: '#fff',
          }}
        >
          {user?.avatar_url ? (
            <img
              src={user.avatar_url}
              alt=""
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                objectFit: 'cover',
              }}
            />
          ) : (
            <div style={{
              width: 28,
              height: 28,
              borderRadius: '50%',
              background: '#535353',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 13,
              fontWeight: 600,
            }}>
              {user?.display_name?.[0]?.toUpperCase() || 'U'}
            </div>
          )}
          <span style={{ fontSize: 13, fontWeight: 600 }}>{user?.display_name}</span>
          <span style={{ fontSize: 10 }}>&#9660;</span>
        </button>
        {dropdownOpen && (
          <div style={{
            position: 'absolute',
            right: 0,
            top: '100%',
            marginTop: 4,
            background: '#282828',
            borderRadius: 4,
            padding: '4px 0',
            minWidth: 160,
            boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
          }}>
            <div
              onClick={() => { navigate('/profile'); setDropdownOpen(false) }}
              style={menuItemStyle}
            >
              Profile
            </div>
            <div
              onClick={() => { logout(); setDropdownOpen(false) }}
              style={menuItemStyle}
            >
              Log out
            </div>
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
  fontSize: 12,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
}

const menuItemStyle = {
  padding: '10px 12px',
  color: '#e0e0e0',
  fontSize: 13,
  cursor: 'pointer',
}
