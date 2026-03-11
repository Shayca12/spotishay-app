import { createContext, useContext, useState, useCallback, useEffect } from 'react'
import api from '../services/api'
import { useToast } from './ToastContext'

const LikeContext = createContext(null)

export function LikeProvider({ children }) {
  const [likedIds, setLikedIds] = useState(new Set())
  const [likedSongs, setLikedSongs] = useState([])
  const { showToast } = useToast()

  const fetchLikedIds = useCallback(() => {
    api.get('/songs/liked/ids')
      .then((res) => setLikedIds(new Set(res.data)))
      .catch(() => {})
  }, [])

  const fetchLikedSongs = useCallback(() => {
    api.get('/songs/liked')
      .then((res) => {
        setLikedSongs(res.data)
        setLikedIds(new Set(res.data.map((s) => s.id)))
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    fetchLikedIds()
  }, [fetchLikedIds])

  const toggleLike = useCallback(async (song) => {
    if (likedIds.has(song.id)) {
      await api.delete(`/songs/${song.id}/like`)
      setLikedIds((s) => { const n = new Set(s); n.delete(song.id); return n })
      setLikedSongs((songs) => songs.filter((s) => s.id !== song.id))
      showToast('Removed from Liked Songs')
    } else {
      await api.post(`/songs/${song.id}/like`, { track_data: song })
      setLikedIds((s) => new Set(s).add(song.id))
      setLikedSongs((songs) => [{ ...song, liked_at: new Date().toISOString() }, ...songs])
      showToast('Added to Liked Songs')
    }
  }, [likedIds, showToast])

  const isLiked = useCallback((songId) => likedIds.has(songId), [likedIds])

  return (
    <LikeContext.Provider value={{
      likedIds, likedSongs, toggleLike, isLiked,
      fetchLikedSongs, likedCount: likedIds.size,
    }}>
      {children}
    </LikeContext.Provider>
  )
}

export function useLikes() {
  return useContext(LikeContext)
}
