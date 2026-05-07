import { useRef, useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { PlayerProvider, usePlayer } from './context/PlayerContext'
import { ToastProvider } from './context/ToastContext'
import { LikeProvider } from './context/LikeContext'
import { LibraryProvider } from './context/LibraryContext'
import Login from './pages/Login'
import Home from './pages/Home'
import Search from './pages/Search'
import PlaylistPage from './pages/PlaylistPage'
import AlbumPage from './pages/AlbumPage'
import ArtistPage from './pages/ArtistPage'
import LikedSongs from './pages/LikedSongs'
import ProfilePage from './pages/ProfilePage'
import Sidebar from './components/Sidebar'
import TopBar from './components/TopBar'
import Player from './components/Player'
import QueuePanel from './components/QueuePanel'
import NowPlaying from './components/NowPlaying'

function PrivateRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <LoadingScreen />
  return user ? children : <Navigate to="/login" />
}

function PublicRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <LoadingScreen />
  return user ? <Navigate to="/" /> : children
}

function LoadingScreen() {
  return (
    <div style={{
      height: '100vh',
      background: '#121212',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: 'Inter, sans-serif',
      gap: 16,
    }}>
      <img
        src="/logo.jpg"
        alt="SpotiShay"
        style={{
          width: 80,
          height: 80,
          borderRadius: '50%',
          objectFit: 'cover',
          objectPosition: 'center top',
          border: '2px solid #1db954',
          boxShadow: '0 0 24px rgba(29,185,84,0.4)',
        }}
      />
      <span style={{ color: '#1db954', fontSize: 24, fontWeight: 700 }}>Spotishay</span>
    </div>
  )
}

function KeyboardShortcuts() {
  const { togglePlay, next, prev, setVolume, volume } = usePlayer()

  useEffect(() => {
    const handler = (e) => {
      // Don't capture when typing in inputs
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return

      switch (e.key) {
        case ' ':
          e.preventDefault()
          togglePlay()
          break
        case 'm':
        case 'M':
          setVolume(volume > 0 ? 0 : 0.7)
          break
        case 'ArrowRight':
          if (e.shiftKey) next()
          break
        case 'ArrowLeft':
          if (e.shiftKey) prev()
          break
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [togglePlay, next, prev, setVolume, volume])

  return null
}

function Layout() {
  const scrollRef = useRef(null)
  const [showQueue, setShowQueue] = useState(false)
  const [showNowPlaying, setShowNowPlaying] = useState(false)

  const toggleQueue = () => {
    setShowQueue((s) => !s)
    if (!showQueue) setShowNowPlaying(false)
  }

  const toggleNowPlaying = () => {
    setShowNowPlaying((s) => !s)
    if (!showNowPlaying) setShowQueue(false)
  }

  return (
    <PlayerProvider>
      <LikeProvider>
      <LibraryProvider>
      <KeyboardShortcuts />
      <div style={styles.layout}>
        <div style={styles.body}>
          <Sidebar />
          <div style={styles.mainWrapper}>
            <div style={styles.main} ref={scrollRef}>
              <TopBar scrollRef={scrollRef} />
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/search" element={<Search />} />
                <Route path="/playlist/:id" element={<PlaylistPage />} />
                <Route path="/album/:id" element={<AlbumPage />} />
                <Route path="/artist/:id" element={<ArtistPage />} />
                <Route path="/liked" element={<LikedSongs />} />
                <Route path="/profile" element={<ProfilePage />} />
              </Routes>
            </div>
          </div>
          {/* Right panel */}
          {showQueue && (
            <div style={styles.rightPanel}>
              <QueuePanel />
            </div>
          )}
          {showNowPlaying && (
            <div style={styles.rightPanel}>
              <NowPlaying />
            </div>
          )}
        </div>
        <Player
          onToggleQueue={toggleQueue}
          showQueue={showQueue}
          onToggleNowPlaying={toggleNowPlaying}
          showNowPlaying={showNowPlaying}
        />
      </div>
    </LibraryProvider>
      </LikeProvider>
    </PlayerProvider>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
            <Route
              path="/*"
              element={
                <PrivateRoute>
                  <Layout />
                </PrivateRoute>
              }
            />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

const styles = {
  layout: {
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    background: '#000',
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    color: '#fff',
    overflow: 'hidden',
  },
  body: {
    display: 'flex',
    flex: 1,
    overflow: 'hidden',
    gap: 8,
    padding: '8px 8px 0',
  },
  mainWrapper: {
    flex: 1,
    borderRadius: 8,
    overflow: 'hidden',
    background: '#121212',
    minWidth: 0,
  },
  main: {
    height: '100%',
    overflow: 'auto',
  },
  rightPanel: {
    width: 320,
    flexShrink: 0,
    overflow: 'hidden',
  },
}
