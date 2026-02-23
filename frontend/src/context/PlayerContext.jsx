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
  const audioRef = useRef(new Audio())

  const currentSong = currentIndex >= 0 ? queue[currentIndex] : null

  useEffect(() => {
    const audio = audioRef.current
    audio.volume = volume
    const onTimeUpdate = () => setCurrentTime(audio.currentTime)
    const onDurationChange = () => setDuration(audio.duration || 0)
    const onEnded = () => handleEnded()
    audio.addEventListener('timeupdate', onTimeUpdate)
    audio.addEventListener('durationchange', onDurationChange)
    audio.addEventListener('ended', onEnded)
    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate)
      audio.removeEventListener('durationchange', onDurationChange)
      audio.removeEventListener('ended', onEnded)
    }
  }, [currentIndex, queue, repeat, manualQueue, shuffle])

  useEffect(() => {
    audioRef.current.volume = volume
  }, [volume])

  const loadAndPlay = useCallback((song) => {
    const token = localStorage.getItem('token')
    const audio = audioRef.current
    audio.src = `/api/songs/${song.id}/stream?token=${token}`
    audio.play()
    setIsPlaying(true)
  }, [])

  const handleEnded = useCallback(() => {
    if (repeat === 'one') {
      audioRef.current.currentTime = 0
      audioRef.current.play()
      return
    }
    if (manualQueue.length > 0) {
      const [nextSong, ...rest] = manualQueue
      setManualQueue(rest)
      const idx = queue.findIndex((s) => s.id === nextSong.id)
      if (idx >= 0) {
        setCurrentIndex(idx)
      } else {
        setQueue((q) => [...q, nextSong])
        setCurrentIndex(queue.length)
      }
      loadAndPlay(nextSong)
      return
    }
    if (shuffle) {
      const remaining = queue.filter((_, i) => i !== currentIndex)
      if (remaining.length > 0) {
        const rand = remaining[Math.floor(Math.random() * remaining.length)]
        const idx = queue.findIndex((s) => s.id === rand.id)
        setCurrentIndex(idx)
        loadAndPlay(rand)
      } else if (repeat === 'all') {
        setCurrentIndex(0)
        loadAndPlay(queue[0])
      } else {
        setIsPlaying(false)
      }
      return
    }
    if (currentIndex < queue.length - 1) {
      const nextIdx = currentIndex + 1
      setCurrentIndex(nextIdx)
      loadAndPlay(queue[nextIdx])
    } else if (repeat === 'all' && queue.length > 0) {
      setCurrentIndex(0)
      loadAndPlay(queue[0])
    } else {
      setIsPlaying(false)
    }
  }, [currentIndex, queue, repeat, shuffle, manualQueue, loadAndPlay])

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

  const togglePlay = () => {
    const audio = audioRef.current
    if (isPlaying) {
      audio.pause()
    } else {
      audio.play()
    }
    setIsPlaying(!isPlaying)
  }

  const next = () => {
    if (manualQueue.length > 0) {
      const [nextSong, ...rest] = manualQueue
      setManualQueue(rest)
      loadAndPlay(nextSong)
      return
    }
    if (shuffle) {
      const remaining = queue.filter((_, i) => i !== currentIndex)
      if (remaining.length > 0) {
        const rand = remaining[Math.floor(Math.random() * remaining.length)]
        setCurrentIndex(queue.findIndex((s) => s.id === rand.id))
        loadAndPlay(rand)
      }
      return
    }
    if (currentIndex < queue.length - 1) {
      const nextIdx = currentIndex + 1
      setCurrentIndex(nextIdx)
      loadAndPlay(queue[nextIdx])
    } else if (repeat === 'all' && queue.length > 0) {
      setCurrentIndex(0)
      loadAndPlay(queue[0])
    }
  }

  const prev = () => {
    if (currentTime > 3) {
      audioRef.current.currentTime = 0
    } else if (currentIndex > 0) {
      const prevIdx = currentIndex - 1
      setCurrentIndex(prevIdx)
      loadAndPlay(queue[prevIdx])
    }
  }

  const seek = (time) => {
    audioRef.current.currentTime = time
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
        volume, shuffle, repeat, queueSource, currentIndex,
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
