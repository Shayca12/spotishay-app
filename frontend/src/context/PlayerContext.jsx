import { createContext, useContext, useState, useRef, useEffect, useCallback } from 'react'

const PlayerContext = createContext(null)

export function PlayerProvider({ children }) {
  const [queue, setQueue] = useState([])
  const [manualQueue, setManualQueue] = useState([])
  const [currentIndex, setCurrentIndex] = useState(-1)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(0.7)
  const [shuffle, setShuffle] = useState(false)
  const [repeat, setRepeat] = useState('off') // off, all, one
  const [queueSource, setQueueSource] = useState('')
  const [error, setError] = useState(null)
  const audioRef = useRef(new Audio())
  const blobUrlRef = useRef(null)

  // Use refs for callback values to avoid re-registering event listeners
  const stateRef = useRef({ queue: [], manualQueue: [], currentIndex: -1, repeat: 'off', shuffle: false })
  stateRef.current = { queue, manualQueue, currentIndex, repeat, shuffle }

  const currentSong = currentIndex >= 0 ? queue[currentIndex] : null

  const cleanupBlobUrl = useCallback(() => {
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current)
      blobUrlRef.current = null
    }
  }, [])

  const loadAndPlay = useCallback(async (song) => {
    const token = localStorage.getItem('token')
    const audio = audioRef.current
    setError(null)

    // Stop current playback
    audio.pause()
    cleanupBlobUrl()

    try {
      // Fetch audio as blob with auth header (not token in URL)
      const response = await fetch(`/api/songs/${song.id}/stream`, {
        headers: { 'Authorization': `Bearer ${token}` },
      })

      if (!response.ok) {
        throw new Error(response.status === 404 ? 'Song not found' : 'Failed to load song')
      }

      const blob = await response.blob()
      const blobUrl = URL.createObjectURL(blob)
      blobUrlRef.current = blobUrl
      audio.src = blobUrl

      // Wait for audio to be ready, then play
      await new Promise((resolve, reject) => {
        const onCanPlay = () => {
          audio.removeEventListener('canplay', onCanPlay)
          audio.removeEventListener('error', onError)
          resolve()
        }
        const onError = () => {
          audio.removeEventListener('canplay', onCanPlay)
          audio.removeEventListener('error', onError)
          reject(new Error('Audio failed to load'))
        }
        audio.addEventListener('canplay', onCanPlay)
        audio.addEventListener('error', onError)
        audio.load()
      })

      const playPromise = audio.play()
      if (playPromise) {
        await playPromise
      }
      setIsPlaying(true)
    } catch (err) {
      console.error('Playback error:', err)
      setError(err.message || 'Playback failed')
      setIsPlaying(false)
    }
  }, [cleanupBlobUrl])

  const handleEnded = useCallback(() => {
    const { queue: q, manualQueue: mq, currentIndex: ci, repeat: r, shuffle: sh } = stateRef.current

    if (r === 'one') {
      audioRef.current.currentTime = 0
      audioRef.current.play().catch(() => setIsPlaying(false))
      return
    }

    if (mq.length > 0) {
      const [nextSong, ...rest] = mq
      setManualQueue(rest)
      const idx = q.findIndex((s) => s.id === nextSong.id)
      if (idx >= 0) {
        setCurrentIndex(idx)
      } else {
        setQueue((prev) => {
          setCurrentIndex(prev.length) // will be the new last index
          return [...prev, nextSong]
        })
      }
      loadAndPlay(nextSong)
      return
    }

    if (sh) {
      const remaining = q.filter((_, i) => i !== ci)
      if (remaining.length > 0) {
        const rand = remaining[Math.floor(Math.random() * remaining.length)]
        const idx = q.findIndex((s) => s.id === rand.id)
        setCurrentIndex(idx)
        loadAndPlay(rand)
      } else if (r === 'all' && q.length > 0) {
        setCurrentIndex(0)
        loadAndPlay(q[0])
      } else {
        setIsPlaying(false)
      }
      return
    }

    if (ci < q.length - 1) {
      const nextIdx = ci + 1
      setCurrentIndex(nextIdx)
      loadAndPlay(q[nextIdx])
    } else if (r === 'all' && q.length > 0) {
      setCurrentIndex(0)
      loadAndPlay(q[0])
    } else {
      setIsPlaying(false)
    }
  }, [loadAndPlay])

  // Register audio event listeners once
  useEffect(() => {
    const audio = audioRef.current
    audio.volume = volume

    const onTimeUpdate = () => setCurrentTime(audio.currentTime)
    const onDurationChange = () => setDuration(audio.duration || 0)
    const onEnded = () => handleEnded()
    const onError = () => {
      setError('Playback error')
      setIsPlaying(false)
    }

    audio.addEventListener('timeupdate', onTimeUpdate)
    audio.addEventListener('durationchange', onDurationChange)
    audio.addEventListener('ended', onEnded)
    audio.addEventListener('error', onError)

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate)
      audio.removeEventListener('durationchange', onDurationChange)
      audio.removeEventListener('ended', onEnded)
      audio.removeEventListener('error', onError)
      audio.pause()
      cleanupBlobUrl()
    }
  }, []) // Run once on mount

  // Update volume separately
  useEffect(() => {
    audioRef.current.volume = volume
  }, [volume])

  // Update handleEnded ref when it changes
  useEffect(() => {
    const audio = audioRef.current
    const onEnded = () => handleEnded()
    audio.addEventListener('ended', onEnded)
    return () => audio.removeEventListener('ended', onEnded)
  }, [handleEnded])

  const playSong = (song, songList = null, source = '') => {
    if (songList) {
      setQueue(songList)
      const idx = songList.findIndex((s) => s.id === song.id)
      setCurrentIndex(idx >= 0 ? idx : 0)
      setQueueSource(source)
    } else if (!queue.find((s) => s.id === song.id)) {
      setQueue([song])
      setCurrentIndex(0)
    } else {
      setCurrentIndex(queue.findIndex((s) => s.id === song.id))
    }
    loadAndPlay(song)
  }

  const togglePlay = async () => {
    const audio = audioRef.current
    if (isPlaying) {
      audio.pause()
      setIsPlaying(false)
    } else {
      try {
        const playPromise = audio.play()
        if (playPromise) await playPromise
        setIsPlaying(true)
      } catch {
        setIsPlaying(false)
      }
    }
  }

  const next = () => {
    const { queue: q, manualQueue: mq, currentIndex: ci, shuffle: sh, repeat: r } = stateRef.current

    if (mq.length > 0) {
      const [nextSong, ...rest] = mq
      setManualQueue(rest)
      loadAndPlay(nextSong)
      return
    }
    if (sh) {
      const remaining = q.filter((_, i) => i !== ci)
      if (remaining.length > 0) {
        const rand = remaining[Math.floor(Math.random() * remaining.length)]
        setCurrentIndex(q.findIndex((s) => s.id === rand.id))
        loadAndPlay(rand)
      }
      return
    }
    if (ci < q.length - 1) {
      const nextIdx = ci + 1
      setCurrentIndex(nextIdx)
      loadAndPlay(q[nextIdx])
    } else if (r === 'all' && q.length > 0) {
      setCurrentIndex(0)
      loadAndPlay(q[0])
    }
  }

  const prev = () => {
    const { queue: q, currentIndex: ci } = stateRef.current
    if (currentTime > 3) {
      audioRef.current.currentTime = 0
    } else if (ci > 0) {
      const prevIdx = ci - 1
      setCurrentIndex(prevIdx)
      loadAndPlay(q[prevIdx])
    }
  }

  const seek = (time) => {
    const audio = audioRef.current
    if (audio.duration && isFinite(time) && time >= 0 && time <= audio.duration) {
      audio.currentTime = time
    }
  }

  const addToQueue = (song) => {
    setManualQueue((q) => [...q, song])
  }

  const removeFromQueue = (index) => {
    setManualQueue((q) => q.filter((_, i) => i !== index))
  }

  const clearManualQueue = () => {
    setManualQueue([])
  }

  const toggleShuffle = () => setShuffle((s) => !s)

  const toggleRepeat = () => {
    setRepeat((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off'))
  }

  return (
    <PlayerContext.Provider
      value={{
        currentSong, queue, manualQueue, isPlaying, currentTime, duration,
        volume, shuffle, repeat, queueSource, currentIndex, error,
        playSong, togglePlay, next, prev, seek, setVolume,
        addToQueue, removeFromQueue, clearManualQueue,
        toggleShuffle, toggleRepeat,
      }}
    >
      {children}
    </PlayerContext.Provider>
  )
}

export function usePlayer() {
  return useContext(PlayerContext)
}
