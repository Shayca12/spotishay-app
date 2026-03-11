import { useState, useRef } from 'react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useLikes } from '../context/LikeContext'
import { useLibrary } from '../context/LibraryContext'

export default function ProfilePage() {
  const { user, updateProfile, uploadAvatar } = useAuth()
  const { showToast } = useToast()
  const { likedCount } = useLikes()
  const { playlists } = useLibrary()
  const [editing, setEditing] = useState(false)
  const [displayName, setDisplayName] = useState(user?.display_name || '')
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef(null)

  const handleSave = async () => {
    if (!displayName.trim()) return
    setSaving(true)
    try {
      await updateProfile(displayName.trim())
      setEditing(false)
      showToast('Profile updated', null, 'success')
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to update profile', null, 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleAvatarClick = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showToast('Only JPEG, PNG, and WebP images are allowed', null, 'error')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast('Image must be 2MB or less', null, 'error')
      return
    }

    setUploading(true)
    try {
      await uploadAvatar(file)
      showToast('Avatar updated', null, 'success')
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to upload avatar', null, 'error')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const memberSince = user?.created_at
    ? new Date(user.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long' })
    : ''

  return (
    <div style={styles.container}>
      {/* Header with gradient */}
      <div style={styles.headerBg}>
        <div style={styles.header}>
          <div className="avatar-wrapper" style={styles.avatarWrapper} onClick={handleAvatarClick}>
            {user?.avatar_url ? (
              <img src={user.avatar_url} alt="Profile" style={styles.avatarImage} key={user.avatar_url} />
            ) : (
              <div style={styles.avatarFallback}>
                {user?.display_name?.[0]?.toUpperCase() || 'U'}
              </div>
            )}
            <div className="avatar-overlay" style={styles.avatarOverlay}>
              {uploading ? (
                <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                  <span className="spinner-light" />
                  <span>Uploading...</span>
                </span>
              ) : (
                <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M21.731 2.269a2.625 2.625 0 0 0-3.712 0l-1.157 1.157 3.712 3.712 1.157-1.157a2.625 2.625 0 0 0 0-3.712zm-2.218 5.93l-3.712-3.712-8.4 8.4a5.25 5.25 0 0 0-1.32 2.214l-.8 2.685a.75.75 0 0 0 .933.933l2.685-.8a5.25 5.25 0 0 0 2.214-1.32l8.4-8.4z"/>
                  </svg>
                  <span style={{ fontSize: 12 }}>Choose photo</span>
                </span>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
          </div>

          <div style={styles.info}>
            <p style={{ color: 'var(--text-secondary)', fontSize: 13, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>
              Profile
            </p>
            {editing ? (
              <div style={styles.editRow}>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  style={styles.nameInput}
                  autoFocus
                  maxLength={50}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSave()
                    if (e.key === 'Escape') { setEditing(false); setDisplayName(user?.display_name || '') }
                  }}
                />
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={handleSave} disabled={saving} style={styles.saveBtn}>
                    {saving ? 'Saving...' : 'Save'}
                  </button>
                  <button onClick={() => { setEditing(false); setDisplayName(user?.display_name || '') }} style={styles.cancelBtn}>
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <h1 style={styles.displayName} onClick={() => setEditing(true)} title="Click to edit">
                {user?.display_name}
              </h1>
            )}
            <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 8 }}>
              {playlists.length} Playlist{playlists.length !== 1 ? 's' : ''} &middot; {likedCount} Liked Song{likedCount !== 1 ? 's' : ''}
            </p>
          </div>
        </div>
      </div>

      {/* Details */}
      <div style={styles.details}>
        <div style={styles.detailRow}>
          <span style={styles.detailLabel}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" style={{ marginRight: 8 }}>
              <path d="M8 1a4 4 0 1 1 0 8A4 4 0 0 1 8 1zm0 10c4.42 0 8 1.79 8 4v1H0v-1c0-2.21 3.58-4 8-4z"/>
            </svg>
            Display Name
          </span>
          <span style={styles.detailValue}>{user?.display_name}</span>
        </div>
        <div style={styles.detailRow}>
          <span style={styles.detailLabel}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" style={{ marginRight: 8 }}>
              <path d="M1 3.5A1.5 1.5 0 0 1 2.5 2h11A1.5 1.5 0 0 1 15 3.5v9a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 1 12.5v-9zm1.5 0v.72l5.5 3.3 5.5-3.3V3.5h-11zM14 5.58l-5.14 3.08a1.5 1.5 0 0 1-1.72 0L2 5.58V12.5h11V5.58z"/>
            </svg>
            Email
          </span>
          <span style={styles.detailValue}>{user?.email}</span>
        </div>
        <div style={{ ...styles.detailRow, borderBottom: 'none' }}>
          <span style={styles.detailLabel}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" style={{ marginRight: 8 }}>
              <path d="M8 0a8 8 0 1 0 0 16A8 8 0 0 0 8 0zm0 2a6 6 0 1 1 0 12A6 6 0 0 1 8 2zm-.25 3a.75.75 0 0 1 .75.75V8h1.75a.75.75 0 0 1 0 1.5H7.75a.75.75 0 0 1-.75-.75V5.75a.75.75 0 0 1 .75-.75z"/>
            </svg>
            Member Since
          </span>
          <span style={styles.detailValue}>{memberSince}</span>
        </div>
      </div>
    </div>
  )
}

const styles = {
  container: {
    minHeight: '100%',
  },
  headerBg: {
    background: 'linear-gradient(180deg, #535353 0%, var(--bg-base) 100%)',
    padding: '64px 24px 24px',
  },
  header: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: 24,
    maxWidth: 800,
  },
  avatarWrapper: {
    position: 'relative',
    width: 180,
    height: 180,
    borderRadius: '50%',
    overflow: 'hidden',
    cursor: 'pointer',
    flexShrink: 0,
    boxShadow: 'var(--shadow-lg)',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  avatarFallback: {
    width: '100%',
    height: '100%',
    background: 'linear-gradient(135deg, var(--bg-highlight) 0%, var(--bg-surface) 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 64,
    fontWeight: 700,
    color: '#fff',
  },
  avatarOverlay: {
    position: 'absolute',
    inset: 0,
    background: 'rgba(0,0,0,0.6)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#fff',
    fontSize: 14,
    fontWeight: 600,
    transition: 'opacity 0.2s',
  },
  info: {
    flex: 1,
    minWidth: 0,
  },
  displayName: {
    color: '#fff',
    fontSize: 48,
    fontWeight: 900,
    margin: 0,
    cursor: 'pointer',
    lineHeight: 1.1,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  editRow: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  nameInput: {
    background: 'var(--bg-highlight)',
    border: '1px solid var(--text-subdued)',
    borderRadius: 6,
    padding: '12px 16px',
    color: '#fff',
    fontSize: 24,
    fontWeight: 700,
    outline: 'none',
    transition: 'border-color 0.15s',
  },
  saveBtn: {
    background: 'var(--accent-green)',
    color: '#000',
    border: 'none',
    borderRadius: 20,
    padding: '10px 24px',
    fontSize: 14,
    fontWeight: 700,
    cursor: 'pointer',
    transition: 'background 0.15s',
  },
  cancelBtn: {
    background: 'transparent',
    color: 'var(--text-secondary)',
    border: '1px solid var(--text-subdued)',
    borderRadius: 20,
    padding: '10px 24px',
    fontSize: 14,
    fontWeight: 700,
    cursor: 'pointer',
    transition: 'all 0.15s',
  },
  details: {
    margin: '24px 24px 0',
    maxWidth: 800,
    background: 'var(--bg-elevated)',
    borderRadius: 8,
    padding: '8px 24px',
  },
  detailRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px 0',
    borderBottom: '1px solid var(--border)',
  },
  detailLabel: {
    color: 'var(--text-secondary)',
    fontSize: 14,
    display: 'flex',
    alignItems: 'center',
  },
  detailValue: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 500,
  },
}
