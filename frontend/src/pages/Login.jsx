import { useState } from 'react'
import { useNavigate, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { login, register, user } = useAuth()
  const navigate = useNavigate()
  const [isSignUp, setIsSignUp] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [serverError, setServerError] = useState('')

  if (user) return <Navigate to="/" />

  const validateForm = () => {
    const errs = {}
    if (!email.trim()) {
      errs.email = 'Email is required'
    } else if (!/^[^@]+@[^@]+\.[^@]+$/.test(email.trim())) {
      errs.email = 'Invalid email format'
    }
    if (!password) {
      errs.password = 'Password is required'
    } else if (password.length < 8) {
      errs.password = 'Password must be at least 8 characters'
    }
    if (isSignUp && password !== confirmPassword) {
      errs.confirmPassword = 'Passwords do not match'
    }
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setServerError('')
    if (!validateForm()) return

    setLoading(true)
    try {
      if (isSignUp) {
        await register(email.trim(), password, displayName.trim() || undefined)
      } else {
        await login(email.trim(), password)
      }
      navigate('/')
    } catch (err) {
      const res = err.response
      if (res?.status === 429) {
        const retryMin = Math.ceil((res.data?.retry_after || 900) / 60)
        setServerError(`Too many attempts. Please try again in ${retryMin} minutes.`)
      } else if (res?.data?.error) {
        setServerError(res.data.error)
      } else {
        setServerError(isSignUp ? 'Registration failed' : 'Invalid email or password')
      }
    } finally {
      setLoading(false)
    }
  }

  const switchMode = () => {
    setIsSignUp(!isSignUp)
    setErrors({})
    setServerError('')
    setConfirmPassword('')
  }

  const passwordStrength = () => {
    if (!password) return null
    let score = 0
    if (password.length >= 8) score++
    if (password.length >= 12) score++
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++
    if (/\d/.test(password)) score++
    if (/[^a-zA-Z0-9]/.test(password)) score++
    if (score <= 1) return { label: 'Weak', color: 'var(--error)', width: '20%' }
    if (score <= 2) return { label: 'Fair', color: '#e5a00d', width: '40%' }
    if (score <= 3) return { label: 'Good', color: '#b8d935', width: '70%' }
    return { label: 'Strong', color: 'var(--accent-green)', width: '100%' }
  }

  const strength = isSignUp ? passwordStrength() : null

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <svg width="50" height="50" viewBox="0 0 24 24" fill="var(--accent-green)" style={{ marginBottom: 16 }}>
          <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/>
        </svg>
        <h1 style={styles.logo}>Spotishay</h1>
        <p style={styles.subtitle}>
          {isSignUp ? 'Sign up to start listening' : 'Log in to continue'}
        </p>

        {serverError && (
          <div style={styles.error} role="alert">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" style={{ flexShrink: 0 }}>
              <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zM7.25 4.5a.75.75 0 0 1 1.5 0v3.25a.75.75 0 0 1-1.5 0V4.5zM8 11a1 1 0 1 1 0-2 1 1 0 0 1 0 2z"/>
            </svg>
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.field}>
            <label style={styles.label}>Email address</label>
            <input
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{
                ...styles.input,
                borderColor: errors.email ? 'var(--error)' : 'transparent',
              }}
            />
            {errors.email && <span style={styles.fieldError}>{errors.email}</span>}
          </div>

          {isSignUp && (
            <div style={styles.field}>
              <label style={styles.label}>
                What should we call you?
              </label>
              <input
                type="text"
                placeholder="Enter a profile name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                style={styles.input}
              />
              <span style={styles.hint}>This appears on your profile.</span>
            </div>
          )}

          <div style={styles.field}>
            <label style={styles.label}>Password</label>
            <input
              type="password"
              placeholder={isSignUp ? 'Create a password' : 'Password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{
                ...styles.input,
                borderColor: errors.password ? 'var(--error)' : 'transparent',
              }}
            />
            {errors.password && <span style={styles.fieldError}>{errors.password}</span>}
            {isSignUp && strength && (
              <div style={{ marginTop: 6 }}>
                <div style={styles.strengthTrack}>
                  <div style={{ ...styles.strengthFill, width: strength.width, background: strength.color }} />
                </div>
                <span style={{ fontSize: 11, color: strength.color }}>{strength.label}</span>
              </div>
            )}
          </div>

          {isSignUp && (
            <div style={styles.field}>
              <label style={styles.label}>Confirm password</label>
              <input
                type="password"
                placeholder="Enter your password again"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                style={{
                  ...styles.input,
                  borderColor: errors.confirmPassword ? 'var(--error)' : 'transparent',
                }}
              />
              {errors.confirmPassword && <span style={styles.fieldError}>{errors.confirmPassword}</span>}
            </div>
          )}

          <button type="submit" disabled={loading} style={styles.button}>
            {loading ? (
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                <span className="spinner" />
                {isSignUp ? 'Creating account...' : 'Logging in...'}
              </span>
            ) : (
              isSignUp ? 'Sign Up' : 'Log In'
            )}
          </button>
        </form>

        <div style={styles.divider}>
          <span style={styles.dividerLine} />
          <span style={styles.dividerText}>or</span>
          <span style={styles.dividerLine} />
        </div>

        <p style={styles.switchText}>
          {isSignUp ? 'Already have an account?' : "Don't have an account?"}
          {' '}
          <span onClick={switchMode} style={styles.switchLink} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && switchMode()}>
            {isSignUp ? 'Log in here' : 'Sign up for Spotishay'}
          </span>
        </p>
      </div>
    </div>
  )
}

const styles = {
  container: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    background: 'linear-gradient(180deg, #1a1a1a 0%, var(--bg-base) 100%)',
    padding: 16,
  },
  card: {
    background: 'var(--bg-elevated)',
    borderRadius: 12,
    padding: '48px 40px',
    width: '100%',
    maxWidth: 400,
    textAlign: 'center',
    boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
  },
  logo: {
    color: '#fff',
    fontSize: 32,
    fontWeight: 800,
    letterSpacing: -0.5,
    margin: '0 0 8px',
  },
  subtitle: {
    color: 'var(--text-secondary)',
    margin: '0 0 32px',
    fontSize: 14,
  },
  error: {
    color: 'var(--error)',
    background: 'rgba(241, 94, 108, 0.1)',
    border: '1px solid rgba(241, 94, 108, 0.2)',
    borderRadius: 6,
    padding: '10px 16px',
    margin: '0 0 16px',
    fontSize: 13,
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    textAlign: 'left',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: 20,
    textAlign: 'left',
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  label: {
    color: '#fff',
    fontSize: 13,
    fontWeight: 600,
  },
  input: {
    background: 'var(--bg-surface)',
    border: '1px solid transparent',
    borderRadius: 6,
    padding: '14px 16px',
    color: '#fff',
    fontSize: 14,
    outline: 'none',
    transition: 'border-color 0.15s, box-shadow 0.15s',
  },
  hint: {
    color: 'var(--text-subdued)',
    fontSize: 11,
  },
  fieldError: {
    color: 'var(--error)',
    fontSize: 12,
  },
  strengthTrack: {
    height: 3,
    background: 'var(--bg-highlight)',
    borderRadius: 2,
    marginBottom: 4,
    overflow: 'hidden',
  },
  strengthFill: {
    height: '100%',
    borderRadius: 2,
    transition: 'width 0.3s, background 0.3s',
  },
  button: {
    background: 'var(--accent-green)',
    color: '#000',
    border: 'none',
    borderRadius: 24,
    padding: '14px',
    fontSize: 16,
    fontWeight: 700,
    cursor: 'pointer',
    marginTop: 4,
    transition: 'background 0.15s, transform 0.1s',
  },
  divider: {
    display: 'flex',
    alignItems: 'center',
    gap: 16,
    margin: '28px 0',
  },
  dividerLine: {
    flex: 1,
    height: 1,
    background: 'var(--bg-highlight)',
  },
  dividerText: {
    color: 'var(--text-subdued)',
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  switchText: {
    color: 'var(--text-secondary)',
    fontSize: 14,
  },
  switchLink: {
    color: '#fff',
    fontWeight: 600,
    cursor: 'pointer',
    textDecoration: 'underline',
    textUnderlineOffset: 2,
  },
}
