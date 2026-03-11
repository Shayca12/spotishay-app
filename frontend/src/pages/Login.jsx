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

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <svg width="50" height="50" viewBox="0 0 24 24" fill="#1db954" style={{ marginBottom: 16 }}>
          <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/>
        </svg>
        <h1 style={styles.logo}>Spotishay</h1>
        <p style={styles.subtitle}>{isSignUp ? 'Create your account' : 'Log in to continue'}</p>

        {serverError && <div style={styles.error}>{serverError}</div>}

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.field}>
            <label style={styles.label}>Email</label>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{
                ...styles.input,
                borderColor: errors.email ? '#f15e6c' : '#444',
              }}
            />
            {errors.email && <span style={styles.fieldError}>{errors.email}</span>}
          </div>

          {isSignUp && (
            <div style={styles.field}>
              <label style={styles.label}>Display Name <span style={{ color: '#6a6a6a', fontWeight: 400 }}>(optional)</span></label>
              <input
                type="text"
                placeholder="How should we call you?"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                style={styles.input}
              />
            </div>
          )}

          <div style={styles.field}>
            <label style={styles.label}>Password</label>
            <input
              type="password"
              placeholder={isSignUp ? 'At least 8 characters' : 'Password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{
                ...styles.input,
                borderColor: errors.password ? '#f15e6c' : '#444',
              }}
            />
            {errors.password && <span style={styles.fieldError}>{errors.password}</span>}
          </div>

          {isSignUp && (
            <div style={styles.field}>
              <label style={styles.label}>Confirm Password</label>
              <input
                type="password"
                placeholder="Repeat your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                style={{
                  ...styles.input,
                  borderColor: errors.confirmPassword ? '#f15e6c' : '#444',
                }}
              />
              {errors.confirmPassword && <span style={styles.fieldError}>{errors.confirmPassword}</span>}
            </div>
          )}

          <button type="submit" disabled={loading} style={styles.button}>
            {loading ? (isSignUp ? 'Creating account...' : 'Logging in...') : (isSignUp ? 'Sign Up' : 'Log In')}
          </button>
        </form>

        <p style={styles.switchText}>
          {isSignUp ? 'Already have an account?' : "Don't have an account?"}
          {' '}
          <span onClick={switchMode} style={styles.switchLink}>
            {isSignUp ? 'Log in' : 'Sign up'}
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
    background: 'linear-gradient(180deg, #1a1a1a 0%, #121212 100%)',
  },
  card: {
    background: '#1e1e1e',
    borderRadius: 12,
    padding: '48px 40px',
    width: 380,
    textAlign: 'center',
    boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
  },
  logo: {
    color: '#fff',
    fontSize: 28,
    fontWeight: 700,
    margin: '0 0 8px',
  },
  subtitle: {
    color: '#b3b3b3',
    margin: '0 0 32px',
    fontSize: 14,
  },
  error: {
    color: '#f15e6c',
    background: 'rgba(241, 94, 108, 0.1)',
    borderRadius: 4,
    padding: '10px 16px',
    margin: '0 0 16px',
    fontSize: 14,
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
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
    background: '#2a2a2a',
    border: '1px solid #444',
    borderRadius: 4,
    padding: '14px 16px',
    color: '#fff',
    fontSize: 14,
    outline: 'none',
    transition: 'border-color 0.15s',
  },
  fieldError: {
    color: '#f15e6c',
    fontSize: 12,
  },
  button: {
    background: '#1db954',
    color: '#000',
    border: 'none',
    borderRadius: 24,
    padding: '14px',
    fontSize: 16,
    fontWeight: 700,
    cursor: 'pointer',
    marginTop: 8,
    transition: 'background 0.15s, transform 0.1s',
  },
  switchText: {
    color: '#b3b3b3',
    fontSize: 13,
    marginTop: 24,
  },
  switchLink: {
    color: '#fff',
    fontWeight: 600,
    cursor: 'pointer',
    textDecoration: 'underline',
  },
}
