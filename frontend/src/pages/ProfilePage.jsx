import { useState, useRef } from 'react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function ProfilePage() {
  const { user, updateProfile, uploadAvatar } = useAuth()
  const { addToast } = useToast()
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
      addToast('Profile updated')
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to update profile')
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
      addToast('Only JPEG, PNG, and WebP images are allowed')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      addToast('Image must be 2MB or less')
      return
    }

    setUploading(true)
    try {
      await uploadAvatar(file)
      addToast('Avatar updated')
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to upload avatar')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const memberSince = user?.created_at
    ? new Date(user.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    : ''

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div className="avatar-wrapper" style={styles.avatarWrapper} onClick={handleAvatarClick}>
          {user?.avatar_url ? (
            <img
              src={user.avatar_url}
              alt="Profile"
              style={styles.avatarImage}
              key={user.avatar_url}
            />
          ) : (
            <div style={styles.avatarFallback}>
              {user?.display_name?.[0]?.toUpperCase() || 'U'}
            </div>
          )}
          <div className="avatar-overlay" style={styles.avatarOverlay}>
            {uploading ? 'Uploading...' : 'Change photo'}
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
          <p style={styles.label}>Profile</p>
          {editing ? (
            <div style={styles.editRow}>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                style={styles.nameInput}
                autoFocus
                maxLength={50}
                onKeyDown={(e) => e.key === 'Enter' && handleSave()}
              />
              <button onClick={handleSave} disabled={saving} style={styles.saveBtn}>
                {saving ? 'Saving...' : 'Save'}
              </button>
              <button onClick={() => { setEditing(false); setDisplayName(user?.display_name || '') }} style={styles.cancelBtn}>
                Cancel
              </button>
            </div>
          ) : (
            <h1 style={styles.displayName} onClick={() => setEditing(true)} title="Click to edit">
              {user?.display_name}
            </h1>
          )}
        </div>
      </div>

      <div style={styles.details}>
        <div style={styles.detailRow}>
          <span style={styles.detailLabel}>Email</span>
          <span style={styles.detailValue}>{user?.email}</span>
        </div>
        <div style={styles.detailRow}>
          <span style={styles.detailLabel}>Display Name</span>
          <span style={styles.detailValue}>{user?.display_name}</span>
        </div>
        <div style={styles.detailRow}>
          <span style={styles.detailLabel}>Member Since</span>
          <span style={styles.detailValue}>{memberSince}</span>
        </div>
      </div>
    </div>
  )
}

const styles = {
  container: {
    padding: '32px 24px',
    maxWidth: 800,
  },
  header: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: 24,
    padding: '40px 0',
  },
  avatarWrapper: {
    position: 'relative',
    width: 180,
    height: 180,
    borderRadius: '50%',
    overflow: 'hidden',
    cursor: 'pointer',
    flexShrink: 0,
    boxShadow: '0 4px 24px rgba(0,0,0,0.5)',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  avatarFallback: {
    width: '100%',
    height: '100%',
    background: 'linear-gradient(135deg, #535353 0%, #333 100%)',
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
  label: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 600,
    margin: '0 0 8px',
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
    alignItems: 'center',
    gap: 12,
  },
  nameInput: {
    background: '#333',
    border: '1px solid #555',
    borderRadius: 4,
    padding: '12px 16px',
    color: '#fff',
    fontSize: 24,
    fontWeight: 700,
    outline: 'none',
    flex: 1,
  },
  saveBtn: {
    background: '#1db954',
    color: '#000',
    border: 'none',
    borderRadius: 20,
    padding: '10px 24px',
    fontSize: 14,
    fontWeight: 700,
    cursor: 'pointer',
  },
  cancelBtn: {
    background: 'transparent',
    color: '#b3b3b3',
    border: '1px solid #727272',
    borderRadius: 20,
    padding: '10px 24px',
    fontSize: 14,
    fontWeight: 700,
    cursor: 'pointer',
  },
  details: {
    marginTop: 32,
    background: '#1a1a1a',
    borderRadius: 8,
    padding: 24,
  },
  detailRow: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '16px 0',
    borderBottom: '1px solid #282828',
  },
  detailLabel: {
    color: '#b3b3b3',
    fontSize: 14,
  },
  detailValue: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 500,
  },
}
