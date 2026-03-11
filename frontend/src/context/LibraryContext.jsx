import { createContext, useContext, useState, useCallback, useEffect } from 'react'
import api from '../services/api'
import { useToast } from './ToastContext'

const LibraryContext = createContext(null)

export function LibraryProvider({ children }) {
  const [playlists, setPlaylists] = useState([])
  const { showToast } = useToast()

  const fetchPlaylists = useCallback(() => {
    api.get('/playlists')
      .then((res) => setPlaylists(res.data))
      .catch(() => {})
  }, [])

  useEffect(() => {
    fetchPlaylists()
  }, [fetchPlaylists])

  const createPlaylist = useCallback(async (name) => {
    const res = await api.post('/playlists', { name })
    setPlaylists((prev) => [...prev, res.data])
    return res.data
  }, [])

  const deletePlaylist = useCallback(async (id) => {
    await api.delete(`/playlists/${id}`)
    setPlaylists((prev) => prev.filter((p) => p.id !== id))
    showToast('Playlist deleted')
  }, [showToast])

  const updatePlaylist = useCallback(async (id, data) => {
    const res = await api.put(`/playlists/${id}`, data)
    setPlaylists((prev) => prev.map((p) => p.id === id ? res.data : p))
    return res.data
  }, [])

  const addSongToPlaylist = useCallback(async (playlistId, song, playlistName) => {
    const res = await api.post(`/playlists/${playlistId}/songs`, { track_data: song })
    setPlaylists((prev) => prev.map((p) => p.id === playlistId ? res.data : p))
    showToast(`Added to ${playlistName}`)
    return res.data
  }, [showToast])

  const removeSongFromPlaylist = useCallback(async (playlistId, songId) => {
    const res = await api.delete(`/playlists/${playlistId}/songs/${songId}`)
    setPlaylists((prev) => prev.map((p) => p.id === playlistId ? res.data : p))
    showToast('Removed from playlist')
    return res.data
  }, [showToast])

  const getPlaylist = useCallback((id) => {
    return playlists.find((p) => p.id === id) || null
  }, [playlists])

  return (
    <LibraryContext.Provider value={{
      playlists, fetchPlaylists, createPlaylist, deletePlaylist,
      updatePlaylist, addSongToPlaylist, removeSongFromPlaylist, getPlaylist,
    }}>
      {children}
    </LibraryContext.Provider>
  )
}

export function useLibrary() {
  return useContext(LibraryContext)
}
