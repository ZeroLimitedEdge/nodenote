import { useState, useEffect } from 'react'
import { AnimatePresence } from 'framer-motion'
import { supabase } from './lib/supabase'
import { useSpaceStore } from './store/spaceStore'
import { useCanvasStore } from './store/canvasStore'
import { encryptData } from './lib/encryption'
import { saveLocalData, loadLocalData, clearLocalData } from './lib/localStorage'
import Canvas from './components/Canvas/Canvas'
import Auth from './components/Auth/Auth'
import { LogIn, LogOut, FolderOpen, Cloud, CloudOff } from 'lucide-react'
import SpaceMenu from './components/SpaceMenu/SpaceMenu'

function App() {
  const [showAuth, setShowAuth] = useState(false)
  const [showSpaceMenu, setShowSpaceMenu] = useState(false)
  const [user, setUser] = useState<{ email: string; id: string } | null>(null)
  const [loading, setLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isOnline, setIsOnline] = useState(false)
  const { spaces, addSpace, setActiveSpace, activeSpaceId, updateSpaceNodes, setSpaces } = useSpaceStore()
  const { nodes, setNodes } = useCanvasStore()

  // Session check and data loading
  useEffect(() => {
    const initApp = async () => {
      try {
        // Check Supabase session
        const { data: { session } } = await supabase.auth.getSession()

        if (session?.user) {
          // User is authorized
          setUser({ email: session.user.email || '', id: session.user.id })
          setIsOnline(true)
          await loadUserSpaces(session.user.id)
          // Clear local data after successful cloud load
          clearLocalData()
        } else {
          // User is not authorized - load from localStorage
          setIsOnline(false)
          await loadLocalSpaces()
        }
      } catch (error) {
        console.error('Initialization error:', error)
        setIsOnline(false)
        await loadLocalSpaces()
      } finally {
        setLoading(false)
      }
    }

    initApp()

    // Subscribe to auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        setUser({ email: session.user.email || '', id: session.user.id })
        setIsOnline(true)
        await loadUserSpaces(session.user.id)
        clearLocalData()
      } else {
        setUser(null)
        setIsOnline(false)
        await loadLocalSpaces()
      }
      setLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  // Load spaces from localStorage (for unauthorized users)
  const loadLocalSpaces = async () => {
    const localData = await loadLocalData()

    if (localData && localData.spaces.length > 0) {
      setSpaces(localData.spaces)

      if (localData.activeSpaceId) {
        setActiveSpace(localData.activeSpaceId)
        const activeSpace = localData.spaces.find(s => s.id === localData.activeSpaceId)
        if (activeSpace) {
          setNodes(activeSpace.nodes || [])
        }
      } else {
        setActiveSpace(localData.spaces[0].id)
        setNodes(localData.spaces[0].nodes || [])
      }
    } else {
      // Create default space
      const defaultSpace = addSpace('Local Space')
      setActiveSpace(defaultSpace.id)
    }
  }

  // Load user spaces from Supabase
  const loadUserSpaces = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('spaces')
        .select('*')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false })

      if (error) throw error

      if (data && data.length > 0) {
        // Convert Supabase data to app format
        const spacesData = data.map(space => ({
          id: space.id,
          name: space.name,
          nodes: space.nodes || [],
          createdAt: new Date(space.created_at).getTime(),
          updatedAt: new Date(space.updated_at).getTime(),
        }))

        setSpaces(spacesData)

        // Select the last active space (first in list)
        setActiveSpace(spacesData[0].id)
        setNodes(spacesData[0].nodes || [])
      } else {
        // Create default space
        const defaultSpace = addSpace('My Space')
        setActiveSpace(defaultSpace.id)
      }
    } catch (error) {
      console.error('Error loading spaces:', error)
      // Create local space on error
      const defaultSpace = addSpace('My Space')
      setActiveSpace(defaultSpace.id)
    }
  }

  // Save nodes on change (auto-save to local state)
  useEffect(() => {
    if (!activeSpaceId || spaces.length === 0) return

    // Auto-save nodes to active space (locally)
    const activeSpace = spaces.find(s => s.id === activeSpaceId)
    if (activeSpace) {
      updateSpaceNodes(activeSpaceId, nodes)
    }
  }, [nodes])

  // Save to Supabase/LocalStorage after editing completes
  const saveToStorage = async () => {
    if (!activeSpaceId || spaces.length === 0) return

    const activeSpace = spaces.find(s => s.id === activeSpaceId)
    if (!activeSpace || !activeSpace.name?.trim()) return

    setIsSaving(true)

    try {
      if (user && isOnline) {
        // Authorized - save to Supabase with encryption
        const encryptedNodes = await encryptData(nodes, user.id)

        const { error } = await supabase
          .from('spaces')
          .upsert({
            id: activeSpaceId,
            user_id: user.id,
            name: activeSpace.name,
            nodes: encryptedNodes,
            encrypted: true,
            updated_at: new Date().toISOString(),
          }, {
            onConflict: 'id'
          })

        if (error) throw error
        console.log('✓ Saved to cloud (encrypted)')
      } else {
        // Not authorized - save locally with encryption
        await saveLocalData({
          spaces: spaces.map(s => ({
            ...s,
            updatedAt: Date.now(),
          })),
          activeSpaceId,
          lastSaved: Date.now(),
        })
        console.log('✓ Saved locally (encrypted)')
      }
    } catch (error) {
      console.error('Save error:', error)
    } finally {
      setIsSaving(false)
    }
  }

  // Debounce for auto-save (save 2 seconds after last change)
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      saveToStorage()
    }, 2000)

    return () => clearTimeout(timeoutId)
  }, [nodes, activeSpaceId, spaces, user, isOnline])

  // Load nodes when switching space
  useEffect(() => {
    if (!activeSpaceId || spaces.length === 0) return

    const activeSpace = spaces.find(s => s.id === activeSpaceId)
    if (activeSpace && activeSpace.nodes) {
      setNodes(activeSpace.nodes)
    }
  }, [activeSpaceId])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    setUser(null)
  }

  if (loading) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-background">
        <div className="text-foreground-muted">Loading...</div>
      </div>
    )
  }

  return (
    <div className="w-full h-full relative">
      {/* Canvas */}
      <Canvas />

      {/* Top bar */}
      <div className="absolute top-4 right-4 z-50 flex items-center gap-2">
        {/* Save indicator */}
        {isSaving && (
          <div className="glass px-3 py-1.5 rounded-lg text-xs text-foreground-muted flex items-center gap-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            Saving...
          </div>
        )}

        {/* Online/offline indicator */}
        <div className={`glass px-2 py-1.5 rounded-lg flex items-center gap-1.5 ${
          isOnline ? 'text-green-400' : 'text-foreground-muted'
        }`}>
          {isOnline ? (
            <Cloud className="w-4 h-4" />
          ) : (
            <CloudOff className="w-4 h-4" />
          )}
        </div>

        {/* Space indicator */}
        {activeSpaceId && (
          <button
            onClick={() => setShowSpaceMenu(true)}
            className="glass px-3 py-1.5 rounded-lg hover:bg-white/10 transition-colors flex items-center gap-2"
          >
            <FolderOpen className="w-4 h-4" />
            <span className="text-sm">
              {spaces.find(s => s.id === activeSpaceId)?.name || 'Select...'}
            </span>
          </button>
        )}

        {user ? (
          <>
            <div className="glass px-3 py-1.5 rounded-lg text-sm">
              <span className="text-foreground-muted">{user.email}</span>
            </div>
            <button
              onClick={handleLogout}
              className="glass px-3 py-1.5 rounded-lg hover:bg-white/10 transition-colors flex items-center gap-2"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </>
        ) : (
          <button
            onClick={() => setShowAuth(true)}
            className="glass px-4 py-2 rounded-lg hover:bg-white/10 transition-colors flex items-center gap-2"
          >
            <LogIn className="w-4 h-4" />
            <span className="text-sm">Sign In</span>
          </button>
        )}
      </div>

      {/* Modals */}
      <AnimatePresence>
        {showAuth && <Auth onClose={() => setShowAuth(false)} />}
        {showSpaceMenu && <SpaceMenu onClose={() => setShowSpaceMenu(false)} />}
      </AnimatePresence>
    </div>
  )
}

export default App
