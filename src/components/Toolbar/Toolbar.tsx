import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useCanvasStore } from '../../store/canvasStore'
import { useSpaceStore } from '../../store/spaceStore'
import { useMobile } from '../../hooks/useMobile'
import { supabase } from '../../lib/supabase'
import { encryptData } from '../../lib/encryption'
import { saveLocalData } from '../../lib/localStorage'
import { Plus, ZoomIn, ZoomOut, Code, Box, FolderOpen, Link, Trash2, Save, Upload, Menu, X } from 'lucide-react'
import MermaidEditor from '../MermaidEditor/MermaidEditor'
import SpaceMenu from '../SpaceMenu/SpaceMenu'
import SaveSpaceModal from '../SaveSpaceModal/SaveSpaceModal'
import ImportModal from '../ImportModal/ImportModal'

export default function Toolbar() {
  const { addNode, nodes, setNodes } = useCanvasStore()
  const { activeSpaceId, updateSpaceNodes, spaces } = useSpaceStore()
  const isMobile = useMobile()
  const [showMermaidEditor, setShowMermaidEditor] = useState(false)
  const [showAddMenu, setShowAddMenu] = useState(false)
  const [showSpaceMenu, setShowSpaceMenu] = useState(false)
  const [showSaveModal, setShowSaveModal] = useState(false)
  const [showImportModal, setShowImportModal] = useState(false)
  const [showMobileMenu, setShowMobileMenu] = useState(false)
  const { connectionMode, setConnectionMode, setConnectionSourceId } = useCanvasStore()
  const { zoom, setZoom } = useCanvasStore()

  const toggleConnectionMode = () => {
    if (connectionMode) {
      setConnectionMode(false)
      setConnectionSourceId(null)
    } else {
      setConnectionMode(true)
    }
  }

  const handleZoomIn = () => setZoom(zoom + 0.1)
  const handleZoomOut = () => setZoom(zoom - 0.1)

  const handleClearSpace = () => {
    if (confirm('Clear current space? All nodes will be deleted.')) {
      setNodes([])
      if (activeSpaceId) {
        updateSpaceNodes(activeSpaceId, [])
      }
    }
  }

  const handleSaveSpace = () => {
    setShowSaveModal(true)
  }

  const handleSaveToSpace = async (spaceName: string) => {
    const user = await supabase.auth.getUser().then(r => r.data.user)
    
    if (activeSpaceId) {
      updateSpaceNodes(activeSpaceId, nodes)
      
      if (user) {
        const encryptedNodes = await encryptData(nodes, user.id)
        await supabase.from('spaces').update({ 
          nodes: encryptedNodes, 
          encrypted: true,
          updated_at: new Date().toISOString() 
        }).eq('id', activeSpaceId)
      } else {
        const { spaces } = useSpaceStore.getState()
        await saveLocalData({
          spaces: spaces.map(s => ({ ...s, updatedAt: Date.now() })),
          activeSpaceId,
          lastSaved: Date.now(),
        })
      }
    } else {
      const newSpace = useSpaceStore.getState().addSpace(spaceName)
      useSpaceStore.getState().setActiveSpace(newSpace.id)
      updateSpaceNodes(newSpace.id, nodes)
      
      if (user) {
        const encryptedNodes = await encryptData(nodes, user.id)
        await supabase.from('spaces').insert({
          id: newSpace.id,
          name: spaceName,
          nodes: encryptedNodes,
          encrypted: true,
        })
      } else {
        const { spaces } = useSpaceStore.getState()
        await saveLocalData({
          spaces: spaces.map(s => ({ ...s, updatedAt: Date.now() })),
          activeSpaceId: newSpace.id,
          lastSaved: Date.now(),
        })
      }
    }
    setShowSaveModal(false)
  }

  const handleImportSpace = (file: File, toNewSpace: boolean, spaceName?: string) => {
    const reader = new FileReader()
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string)
        if (data.nodes && Array.isArray(data.nodes)) {
          if (toNewSpace && spaceName) {
            const newSpace = useSpaceStore.getState().addSpace(spaceName)
            useSpaceStore.getState().setActiveSpace(newSpace.id)
            setNodes(data.nodes)
            updateSpaceNodes(newSpace.id, data.nodes)
          } else if (activeSpaceId) {
            setNodes(data.nodes)
            updateSpaceNodes(activeSpaceId, data.nodes)
          }
          setShowImportModal(false)
        }
      } catch (err) {
        alert('Error reading file')
      }
    }
    reader.readAsText(file)
  }
  
  const handleAddNode = (type: 'default' | 'mermaid' | 'group' = 'default') => {
    const centerOffset = {
      x: -useCanvasStore.getState().pan.x + window.innerWidth / 2,
      y: -useCanvasStore.getState().pan.y + window.innerHeight / 2,
    }

    const newNode = {
      title: '',
      type,
      x: centerOffset.x - 100,
      y: centerOffset.y - 30,
      width: 200,
      height: 60,
      parentId: null,
    }

    const added = addNode(newNode)
    setShowAddMenu(false)
    
    setTimeout(() => {
      useCanvasStore.getState().selectNode(added.id)
    }, 0)
    
    if (type === 'mermaid') {
      setShowMermaidEditor(true)
    }
  }

  const handleExport = () => {
    const data = JSON.stringify({ nodes }, null, 2)
    const blob = new Blob([data], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `nodenote-export-${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      {/* Mobile Menu */}
      {isMobile && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100]">
          <button
            onClick={(e) => {
              e.stopPropagation()
              setShowMobileMenu(!showMobileMenu)
            }}
            className="glass px-5 py-4 rounded-full hover:bg-white/10 transition-colors shadow-lg"
            style={{ pointerEvents: 'auto' }}
          >
            {showMobileMenu ? (
              <X className="w-6 h-6" />
            ) : (
              <Menu className="w-6 h-6" />
            )}
          </button>

          <AnimatePresence>
            {showMobileMenu && (
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 20, scale: 0.95 }}
                className="fixed bottom-24 left-1/2 -translate-x-1/2 glass-strong rounded-2xl p-4 min-w-[300px] z-[100] shadow-2xl"
                style={{ pointerEvents: 'auto' }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex flex-col gap-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      setShowSpaceMenu(true)
                      setShowMobileMenu(false)
                    }}
                    className="flex items-center gap-3 px-4 py-4 hover:bg-white/10 rounded-xl transition-colors"
                    style={{ touchAction: 'manipulation' }}
                  >
                    <FolderOpen className="w-5 h-5" />
                    <span className="text-sm font-medium">Spaces</span>
                  </button>

                  <div className="relative">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        setShowAddMenu(!showAddMenu)
                      }}
                      className="flex items-center gap-3 px-4 py-4 hover:bg-white/10 rounded-xl transition-colors w-full"
                      style={{ touchAction: 'manipulation' }}
                    >
                      <Plus className="w-5 h-5" />
                      <span className="text-sm font-medium">Add Node</span>
                      <svg className={`w-4 h-4 ml-auto transition-transform ${showAddMenu ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M6 9l6 6 6-6"/>
                      </svg>
                    </button>

                    <AnimatePresence>
                      {showAddMenu && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="pl-4 pr-4 py-2 flex flex-col gap-1">
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                handleAddNode('default')
                                setShowMobileMenu(false)
                              }}
                              className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 rounded-xl transition-colors text-sm"
                            >
                              <Plus className="w-4 h-4" />
                              <span>Node</span>
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                handleAddNode('group')
                                setShowMobileMenu(false)
                              }}
                              className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 rounded-xl transition-colors text-sm"
                            >
                              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <rect x="3" y="3" width="18" height="18" rx="2"/>
                              </svg>
                              <span>Group</span>
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                handleAddNode('mermaid')
                                setShowMobileMenu(false)
                              }}
                              className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 rounded-xl transition-colors text-sm"
                            >
                              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <polyline points="16 18 22 12 16 6"/>
                                <polyline points="8 6 2 12 8 18"/>
                              </svg>
                              <span>Mermaid</span>
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      toggleConnectionMode()
                      setShowMobileMenu(false)
                    }}
                    className={`flex items-center gap-3 px-4 py-4 rounded-xl transition-colors ${
                      connectionMode ? 'bg-green-500/20 text-green-400' : 'hover:bg-white/10'
                    }`}
                    style={{ touchAction: 'manipulation' }}
                  >
                    <Link className="w-5 h-5" />
                    <span className="text-sm font-medium">
                      {connectionMode ? 'Select Node...' : 'Connect Nodes'}
                    </span>
                  </button>

                  <div className="h-px bg-white/10 my-1" />

                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      handleSaveSpace()
                      setShowMobileMenu(false)
                    }}
                    className="flex items-center gap-3 px-4 py-4 hover:bg-white/10 rounded-xl transition-colors"
                    style={{ touchAction: 'manipulation' }}
                  >
                    <Save className="w-5 h-5 text-green-400" />
                    <span className="text-sm font-medium">Save</span>
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      document.querySelector<HTMLInputElement>('input[type="file"]')?.click()
                      setShowMobileMenu(false)
                    }}
                    className="flex items-center gap-3 px-4 py-4 hover:bg-white/10 rounded-xl transition-colors"
                    style={{ touchAction: 'manipulation' }}
                  >
                    <Upload className="w-5 h-5" />
                    <span className="text-sm font-medium">Import</span>
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      handleExport()
                      setShowMobileMenu(false)
                    }}
                    className="flex items-center gap-3 px-4 py-4 hover:bg-white/10 rounded-xl transition-colors"
                    style={{ touchAction: 'manipulation' }}
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>
                    </svg>
                    <span className="text-sm font-medium">Export</span>
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      if (confirm('Clear current space? All nodes will be deleted.')) {
                        setNodes([])
                        if (activeSpaceId) {
                          updateSpaceNodes(activeSpaceId, [])
                        }
                        setShowMobileMenu(false)
                      }
                    }}
                    className="flex items-center gap-3 px-4 py-4 hover:bg-white/10 rounded-xl transition-colors text-red-400"
                    style={{ touchAction: 'manipulation' }}
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                    </svg>
                    <span className="text-sm font-medium">Clear Space</span>
                  </button>

                  <div className="h-px bg-white/10 my-1" />

                  <div className="flex items-center justify-between px-2 py-2">
                    <button onClick={(e) => { e.stopPropagation(); handleZoomOut() }} className="p-3 hover:bg-white/10 rounded-lg">
                      <ZoomOut className="w-5 h-5" />
                    </button>
                    <span className="text-sm font-medium text-foreground-muted">{Math.round(zoom * 100)}%</span>
                    <button onClick={(e) => { e.stopPropagation(); handleZoomIn() }} className="p-3 hover:bg-white/10 rounded-lg">
                      <ZoomIn className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Desktop Toolbar */}
      {!isMobile && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 glass px-4 py-2 rounded-xl flex items-center gap-2 z-50">
          <button
            onClick={() => setShowSpaceMenu(true)}
            className="flex items-center gap-2 px-3 py-1.5 hover:bg-white/10 rounded-lg transition-colors"
          >
            <FolderOpen className="w-4 h-4" />
          </button>

          <div className="w-px h-6 bg-white/10" />

          <button
            onClick={toggleConnectionMode}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg transition-colors ${
              connectionMode ? 'bg-green-500/20 text-green-400' : 'hover:bg-white/10'
            }`}
          >
            <Link className="w-4 h-4" />
            <span className="text-sm">{connectionMode ? 'Connecting...' : 'Connect'}</span>
          </button>

          <div className="w-px h-6 bg-white/10" />

          <div className="flex items-center gap-1">
            <button onClick={handleClearSpace} className="p-1.5 hover:bg-white/10 rounded-lg">
              <Trash2 className="w-4 h-4 text-red-400" />
            </button>
            <button onClick={handleSaveSpace} className="p-1.5 hover:bg-white/10 rounded-lg">
              <Save className="w-4 h-4 text-green-400" />
            </button>
            <button onClick={() => document.querySelector<HTMLInputElement>('input[type="file"]')?.click()} className="p-1.5 hover:bg-white/10 rounded-lg">
              <Upload className="w-4 h-4" />
            </button>
          </div>

          <div className="w-px h-6 bg-white/10" />

          <div className="relative">
            <button
              onClick={() => setShowAddMenu(!showAddMenu)}
              className="flex items-center gap-2 px-3 py-1.5 bg-white text-black rounded-lg text-sm font-medium hover:bg-white/90"
            >
              <Plus className="w-4 h-4" />
              Add
            </button>

            <AnimatePresence>
              {showAddMenu && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="absolute top-full left-0 mt-1 glass-strong rounded-lg py-1 min-w-[180px]"
                >
                  <button onClick={() => handleAddNode('default')} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-2">
                    <Plus className="w-4 h-4" /> Node
                  </button>
                  <button onClick={() => handleAddNode('group')} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-2">
                    <Box className="w-4 h-4" /> Group
                  </button>
                  <button onClick={() => handleAddNode('mermaid')} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-2">
                    <Code className="w-4 h-4" /> Mermaid
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="w-px h-6 bg-white/10" />

          <button onClick={handleZoomOut} className="p-1.5 hover:bg-white/10 rounded-lg">
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs">{Math.round(zoom * 100)}%</span>
          <button onClick={handleZoomIn} className="p-1.5 hover:bg-white/10 rounded-lg">
            <ZoomIn className="w-4 h-4" />
          </button>

          <div className="w-px h-6 bg-white/10" />

          <button onClick={handleExport} className="px-3 py-1.5 text-sm hover:bg-white/10 rounded-lg">
            Export
          </button>
        </div>
      )}

      <AnimatePresence>
        {showMermaidEditor && <MermaidEditor onClose={() => setShowMermaidEditor(false)} />}
        {showSpaceMenu && <SpaceMenu onClose={() => setShowSpaceMenu(false)} />}
        {showSaveModal && (
          <SaveSpaceModal
            isOpen={showSaveModal}
            spaceName={activeSpaceId ? spaces.find(s => s.id === activeSpaceId)?.name || '' : ''}
            onClose={() => setShowSaveModal(false)}
            onSave={handleSaveToSpace}
          />
        )}
        {showImportModal && (
          <ImportModal
            isOpen={showImportModal}
            hasActiveSpace={!!activeSpaceId}
            onClose={() => setShowImportModal(false)}
            onImport={handleImportSpace}
          />
        )}
      </AnimatePresence>
    </>
  )
}
