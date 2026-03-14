import { useState, useRef, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { useCanvasStore } from '../../store/canvasStore'
import type { NodeData } from '../../types'
import { Image, FileText, Type } from 'lucide-react'

interface NodeProps {
  node: NodeData
  isSelected: boolean
  onDrag: (nodeId: string, x: number, y: number) => void
  onAddClick: (nodeId: string, clientX: number, clientY: number) => void
}

export default function Node({ node, isSelected, onDrag, onAddClick }: NodeProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editingField, setEditingField] = useState<'title' | 'content' | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [title, setTitle] = useState(node.title)
  const [content, setContent] = useState(node.content || '')
  const [btnPosition, setBtnPosition] = useState({ x: 100, y: -20 })
  const [showContextMenu, setShowContextMenu] = useState(false)
  const [contextMenuPos, setContextMenuPos] = useState({ x: 0, y: 0 })

  const nodeRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const dragStart = useRef({ x: 0, y: 0 })
  const addButtonRef = useRef<HTMLButtonElement>(null)
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const longPressPosRef = useRef({ x: 0, y: 0 })

  const { selectNode, updateNode, connectionMode, connectionSourceId, connectNodes } = useCanvasStore()

  // Auto-focus when editing starts
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
    }
  }, [isEditing])

  // Sync state when node changes
  useEffect(() => {
    setTitle(node.title)
    setContent(node.content || '')
  }, [node.title, node.content])

  // Start editing if node was just created
  useEffect(() => {
    if (!node.title && !isEditing && !isDragging) {
      setIsEditing(true)
      setEditingField('title')
    }
  }, [node.title, isEditing, isDragging])

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    // Ignore if click is on buttons
    if ((e.target as HTMLElement).closest('.node-button') || (e.target as HTMLElement).closest('.add-button')) {
      return
    }

    // Don't drag in connection mode
    if (connectionMode) {
      return
    }

    e.stopPropagation()

    if (e.button === 2) {
      // Right click - select
      selectNode(node.id)
      return
    }

    if (e.button !== 0) return

    selectNode(node.id)
    setIsDragging(true)
    dragStart.current = {
      x: e.clientX - node.x,
      y: e.clientY - node.y,
    }
  }, [node.id, node.x, node.y, selectNode, connectionMode])

  // Touch start handler for mobile
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    // Ignore if touch is on buttons
    if ((e.target as HTMLElement).closest('.node-button') || (e.target as HTMLElement).closest('.add-button')) {
      return
    }

    // Don't drag in connection mode
    if (connectionMode) {
      return
    }

    e.stopPropagation()

    selectNode(node.id)
    
    // Start long press timer for context menu
    const touch = e.touches[0]
    longPressPosRef.current = { x: touch.clientX, y: touch.clientY }
    longPressTimerRef.current = setTimeout(() => {
      setShowContextMenu(true)
      setContextMenuPos({ x: touch.clientX, y: touch.clientY })
      longPressTimerRef.current = null
    }, 500)
    
    setIsDragging(true)
    dragStart.current = {
      x: touch.clientX - node.x,
      y: touch.clientY - node.y,
    }
  }, [node.id, node.x, node.y, selectNode, connectionMode])
  
  useEffect(() => {
    if (!isDragging) return

    const handleMouseMove = (e: MouseEvent) => {
      const newX = e.clientX - dragStart.current.x
      const newY = e.clientY - dragStart.current.y
      onDrag(node.id, newX, newY)
    }

    const handleMouseUp = () => {
      setIsDragging(false)
    }

    // Use capture phase for reliability
    window.addEventListener('mousemove', handleMouseMove, true)
    window.addEventListener('mouseup', handleMouseUp, true)

    return () => {
      window.removeEventListener('mousemove', handleMouseMove, true)
      window.removeEventListener('mouseup', handleMouseUp, true)
    }
  }, [isDragging, node.id, onDrag])

  // Touch handling for mobile drag
  useEffect(() => {
    if (!isDragging) return

    const handleTouchMove = (e: TouchEvent) => {
      e.preventDefault()
      // Cancel long press if finger moves significantly
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current)
        longPressTimerRef.current = null
      }
      const touch = e.touches[0]
      const newX = touch.clientX - dragStart.current.x
      const newY = touch.clientY - dragStart.current.y
      onDrag(node.id, newX, newY)
    }

    const handleTouchEnd = () => {
      setIsDragging(false)
      // Cancel long press on touch end
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current)
        longPressTimerRef.current = null
      }
    }

    window.addEventListener('touchmove', handleTouchMove, { passive: false })
    window.addEventListener('touchend', handleTouchEnd)

    return () => {
      window.removeEventListener('touchmove', handleTouchMove)
      window.removeEventListener('touchend', handleTouchEnd)
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current)
      }
    }
  }, [isDragging, node.id, onDrag])
  
  const handleSave = () => {
    const updates: Partial<NodeData> = {}
    if (editingField === 'title') {
      updates.title = title
    } else if (editingField === 'content') {
      updates.content = content
    }
    updateNode(node.id, updates)
    setIsEditing(false)
    setEditingField(null)
  }

  const handleBlur = (e: React.FocusEvent) => {
    e.stopPropagation()
    handleSave()
  }

  const handleTitleClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    setIsEditing(true)
    setEditingField('title')
  }

  const handleContentClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    setIsEditing(true)
    setEditingField('content')
  }
  
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!nodeRef.current) return
    
    const rect = nodeRef.current.getBoundingClientRect()
    const centerX = rect.left + rect.width / 2
    const centerY = rect.top + rect.height / 2

    // Vector from center to cursor
    const dx = e.clientX - centerX
    const dy = e.clientY - centerY

    // Find intersection point of ray with rectangle
    const halfWidth = rect.width / 2
    const halfHeight = rect.height / 2
    
    // Find where the ray intersects the rectangle
    const absDx = Math.abs(dx)
    const absDy = Math.abs(dy)

    let borderX: number
    let borderY: number

    // Determine which side of the rectangle is intersected
    if (absDx / halfWidth > absDy / halfHeight) {
      // Intersection with left or right side
      borderX = dx > 0 ? halfWidth : -halfWidth
      borderY = (dy / absDx) * halfWidth
    } else {
      // Intersection with top or bottom side
      borderY = dy > 0 ? halfHeight : -halfHeight
      borderX = (dx / absDy) * halfHeight
    }

    // Button position: on border + 20px offset
    const offset = 20
    const angle = Math.atan2(dy, dx)
    const finalX = borderX + Math.cos(angle) * offset
    const finalY = borderY + Math.sin(angle) * offset

    // Update position via state for smoothness
    setBtnPosition({ x: finalX - 14, y: finalY - 14 })
  }, [])

  // Handle click in connection mode
  const handleConnectClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation()
    if (connectionMode && connectionSourceId && connectionSourceId !== node.id) {
      // Connect two nodes
      connectNodes(connectionSourceId, node.id)
    } else if (connectionMode) {
      // Select first node as source
      useCanvasStore.getState().setConnectionSourceId(node.id)
    }
  }, [connectionMode, connectionSourceId, node.id, connectNodes])
  
  const getNodeTypeIcon = () => {
    switch (node.type) {
      case 'photo':
        return <Image className="w-3 h-3" />
      case 'note':
        return <FileText className="w-3 h-3" />
      default:
        return <Type className="w-3 h-3" />
    }
  }
  
  const getNodeSize = () => {
    switch (node.type) {
      case 'note':
        return { width: node.width, height: Math.max(node.height, 150) }
      case 'photo':
        return { width: node.width, height: node.height }
      default:
        return { width: node.width, height: node.height }
    }
  }
  
  const size = getNodeSize()
  
  return (
    <>
      <motion.div
        ref={nodeRef}
        data-node-id={node.id}
        className={`node-container absolute glass-strong rounded-2xl border pointer-events-auto ${
          isSelected ? 'ring-1 ring-white/50' : 'border-white/10'
        } ${isDragging ? 'cursor-grabbing' : 'cursor-grab'} ${
          connectionMode && connectionSourceId === node.id ? 'ring-2 ring-green-500' :
          connectionMode && connectionSourceId ? 'ring-1 ring-green-500/50 cursor-pointer' : ''
        } group`}
        style={{
          left: node.x,
          top: node.y,
          width: size.width,
          minHeight: size.height,
        }}
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ 
          opacity: 1, 
          scale: 1,
          boxShadow: isSelected ? '0 0 20px rgba(255,255,255,0.1)' : 'none'
        }}
        exit={{ opacity: 0, scale: 0.8 }}
        transition={{ duration: 0.15 }}
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
        onMouseMove={handleMouseMove}
        onMouseEnter={() => {
          // Сбрасываем позицию при входе - верх по центру
          setBtnPosition({ x: size.width / 2 - 14, y: -20 })
        }}
        onClick={handleConnectClick}
      >
        {/* Тип ноды */}
        <div className="absolute top-2 left-2 text-foreground-muted opacity-50">
          {getNodeTypeIcon()}
        </div>
        
        {/* Кнопка + */}
        <motion.button
          ref={addButtonRef}
          className="add-button absolute z-30 w-7 h-7 glass-strong rounded-full flex items-center justify-center hover:bg-white hover:text-black transition-colors shadow-lg opacity-0 group-hover:opacity-100"
          style={{
            left: '50%',
            top: '50%',
          }}
          animate={{
            x: btnPosition.x,
            y: btnPosition.y,
            scale: 1,
          }}
          initial={{ scale: 0 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25, mass: 0.5 }}
          onMouseDown={(e) => {
            e.stopPropagation()
            e.preventDefault()
          }}
          onClick={(e) => {
            e.stopPropagation()
            e.preventDefault()
            // Создаём ноду сразу в координатах клика
            onAddClick(node.id, e.clientX, e.clientY)
          }}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M7 2V12M2 7H12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          </svg>
        </motion.button>
        
        {/* Контент ноды */}
        <div className="p-4 flex flex-col items-center justify-center h-full">
          {node.type === 'photo' && node.imageUrl ? (
            <img 
              src={node.imageUrl} 
              alt={node.title}
              className="w-full h-full object-cover rounded-lg"
            />
          ) : node.type === 'note' ? (
            <div className="w-full h-full flex flex-col gap-2">
              {isEditing && editingField === 'title' ? (
                <input
                  ref={inputRef}
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  onBlur={handleBlur}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleSave()
                    }
                  }}
                  onMouseDown={(e) => e.stopPropagation()}
                  className="w-full bg-transparent text-center text-sm font-semibold text-foreground outline-none"
                  placeholder="Title..."
                />
              ) : (
                <h3
                  className="text-center text-sm font-semibold text-foreground cursor-pointer hover:text-white/80 transition-colors"
                  onClick={handleTitleClick}
                >
                  {node.title || 'Title'}
                </h3>
              )}

              {isEditing && editingField === 'content' ? (
                <textarea
                  ref={textareaRef}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  onBlur={handleBlur}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && e.ctrlKey) {
                      e.preventDefault()
                      handleSave()
                    }
                  }}
                  onMouseDown={(e) => e.stopPropagation()}
                  className="w-full flex-1 bg-transparent text-center text-xs text-foreground-muted outline-none resize-none"
                  placeholder="Note text..."
                />
              ) : (
                <p
                  className="text-center text-xs text-foreground-muted flex-1 cursor-pointer hover:text-white/80 transition-colors"
                  onClick={handleContentClick}
                >
                  {node.content || 'Click to edit...'}
                </p>
              )}
            </div>
          ) : (
            // Default node
            isEditing ? (
              <input
                ref={inputRef}
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onBlur={handleSave}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleSave()
                  }
                  if (e.key === 'Escape') {
                    handleSave()
                  }
                }}
                className="w-full bg-transparent text-center text-sm text-foreground outline-none"
                placeholder="Enter text..."
              />
            ) : (
              <span
                className="text-center text-sm text-foreground"
                onClick={() => setIsEditing(true)}
              >
                {node.title || 'Empty node'}
              </span>
            )
          )}
        </div>
      </motion.div>

      {/* Context menu for mobile long press */}
      {showContextMenu && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setShowContextMenu(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed glass-strong rounded-xl p-2 z-50 min-w-[180px]"
            style={{
              left: Math.min(contextMenuPos.x, window.innerWidth - 200),
              top: Math.min(contextMenuPos.y, window.innerHeight - 200),
            }}
          >
            <div className="flex items-center justify-between mb-2 pb-2 border-b border-white/10">
              <span className="text-xs text-foreground-muted">Node</span>
              <button onClick={() => setShowContextMenu(false)} className="p-1 hover:bg-white/10 rounded">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M10.5 3.5L3.5 10.5M3.5 3.5L10.5 10.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              </button>
            </div>

            <button
              onClick={() => {
                selectNode(node.id)
                if (connectionMode && connectionSourceId && connectionSourceId !== node.id) {
                  connectNodes(connectionSourceId, node.id)
                } else if (connectionMode) {
                  useCanvasStore.getState().setConnectionSourceId(node.id)
                }
                setShowContextMenu(false)
              }}
              className={`w-full flex items-center gap-2 px-3 py-2 hover:bg-white/10 rounded-lg text-sm ${
                connectionMode && connectionSourceId === node.id ? 'bg-green-500/20 text-green-400' : ''
              }`}
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
                <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
              </svg>
              {connectionMode && connectionSourceId === node.id ? 'Connecting...' : 'Create connection'}
            </button>

            <button
              onClick={() => {
                useCanvasStore.getState().deleteNode(node.id)
                setShowContextMenu(false)
              }}
              className="w-full flex items-center gap-2 px-3 py-2 hover:bg-white/10 rounded-lg text-sm text-red-400"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
              </svg>
              Delete
            </button>
          </motion.div>
        </>
      )}
    </>
  )
}
