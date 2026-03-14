import { useEffect, useRef, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useCanvasStore } from '../../store/canvasStore'
import type { NodeData } from '../../types'
import Node from '../Node/Node'
import Toolbar from '../Toolbar/Toolbar'
import ContextMenu from './ContextMenu'
import { Link } from 'lucide-react'

export default function Canvas() {
  const { zoom, pan, nodes, selectedNodeId, selectNode, addNode, connectionMode, connectionSourceId } = useCanvasStore()
  const containerRef = useRef<HTMLDivElement>(null)
  const isPanningRef = useRef(false)
  const panStartRef = useRef({ x: 0, y: 0 })
  const panStartPositionRef = useRef({ x: 0, y: 0 })
  const hasPannedRef = useRef(false)
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const longPressPosRef = useRef({ x: 0, y: 0 })

  // Context menu
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; nodeId?: string } | null>(null)

  // Wheel handling for zoom and pan
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault()
      
      if (e.ctrlKey || e.metaKey) {
        const delta = -e.deltaY * 0.001
        const newZoom = zoom + delta
        useCanvasStore.getState().setZoom(Math.max(0.1, Math.min(3, newZoom)))
      } else {
        useCanvasStore.getState().setPan({
          x: pan.x - e.deltaX,
          y: pan.y - e.deltaY,
        })
      }
    }
    
    container.addEventListener('wheel', handleWheel, { passive: false })
    return () => container.removeEventListener('wheel', handleWheel)
  }, [zoom, pan])

  // Touch handling for mobile (pinch to zoom, pan)
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let initialPinchDistance = 0
    let initialZoom = zoom
    let touchStartPos = { x: 0, y: 0 }
    let panStartPos = { x: 0, y: 0 }

    const getTouchDistance = (e: TouchEvent) => {
      const dx = e.touches[0].clientX - e.touches[1].clientX
      const dy = e.touches[0].clientY - e.touches[1].clientY
      return Math.sqrt(dx * dx + dy * dy)
    }

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        // Single touch - start panning or long press
        const target = e.touches[0].target as HTMLElement
        if (target.closest('.node-container') || target.closest('.toolbar') || target.closest('button') || target.closest('.add-button')) {
          return
        }
        touchStartPos = { x: e.touches[0].clientX, y: e.touches[0].clientY }
        panStartPos = { ...pan }
        
        // Start long press timer for context menu
        longPressPosRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
        longPressTimerRef.current = setTimeout(() => {
          // Long press detected - show context menu
          const rect = container.getBoundingClientRect()
          const canvasX = (longPressPosRef.current.x - rect.left - pan.x) / zoom
          const canvasY = (longPressPosRef.current.y - rect.top - pan.y) / zoom

          const newNode = addNode({
            title: '',
            type: 'default',
            x: canvasX,
            y: canvasY,
            width: 200,
            height: 60,
            parentId: null,
          })

          selectNode(newNode.id)
          longPressTimerRef.current = null
        }, 500)
      } else if (e.touches.length === 2) {
        // Two fingers - pinch to zoom
        initialPinchDistance = getTouchDistance(e)
        initialZoom = zoom
        // Cancel long press on pinch
        if (longPressTimerRef.current) {
          clearTimeout(longPressTimerRef.current)
          longPressTimerRef.current = null
        }
      }
    }

    const handleTouchMove = (e: TouchEvent) => {
      // Cancel long press if finger moves
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current)
        longPressTimerRef.current = null
      }
      
      if (e.touches.length === 1 && touchStartPos.x !== 0) {
        // Single touch pan
        const dx = e.touches[0].clientX - touchStartPos.x
        const dy = e.touches[0].clientY - touchStartPos.y
        useCanvasStore.getState().setPan({
          x: panStartPos.x + dx,
          y: panStartPos.y + dy,
        })
      } else if (e.touches.length === 2 && initialPinchDistance > 0) {
        // Pinch zoom
        e.preventDefault()
        const currentDistance = getTouchDistance(e)
        const delta = (currentDistance - initialPinchDistance) * 0.005
        const newZoom = initialZoom + delta
        useCanvasStore.getState().setZoom(Math.max(0.1, Math.min(3, newZoom)))
      }
    }

    const handleTouchEnd = () => {
      touchStartPos = { x: 0, y: 0 }
      panStartPos = { x: 0, y: 0 }
      initialPinchDistance = 0
      // Cancel long press on touch end
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current)
        longPressTimerRef.current = null
      }
    }

    container.addEventListener('touchstart', handleTouchStart, { passive: true })
    container.addEventListener('touchmove', handleTouchMove, { passive: false })
    container.addEventListener('touchend', handleTouchEnd)

    return () => {
      container.removeEventListener('touchstart', handleTouchStart)
      container.removeEventListener('touchmove', handleTouchMove)
      container.removeEventListener('touchend', handleTouchEnd)
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current)
      }
    }
  }, [zoom, pan])

  // Canvas drag handling
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      if (target.closest('.node-container') || target.closest('.toolbar') || target.closest('button') || target.closest('.add-button')) {
        return
      }

      isPanningRef.current = true
      panStartRef.current = { x: e.clientX, y: e.clientY }
      panStartPositionRef.current = { ...pan }
      hasPannedRef.current = false
    }

    const handleMouseMove = (e: MouseEvent) => {
      if (!isPanningRef.current) return

      const dx = e.clientX - panStartRef.current.x
      const dy = e.clientY - panStartRef.current.y

      if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
        hasPannedRef.current = true
      }

      useCanvasStore.getState().setPan({
        x: panStartPositionRef.current.x + dx,
        y: panStartPositionRef.current.y + dy,
      })
    }

    const handleMouseUp = () => {
      isPanningRef.current = false
    }

    container.addEventListener('mousedown', handleMouseDown)
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)

    return () => {
      container.removeEventListener('mousedown', handleMouseDown)
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [pan])

  // Background click - reset focus if in edit mode
  const handleBackgroundClick = (e: React.MouseEvent) => {
    // If there was a drag - don't process
    if (hasPannedRef.current) {
      hasPannedRef.current = false
      return
    }

    // Check that the click was on the container (background)
    if (e.target !== containerRef.current) {
      return
    }

    // If menu is open - close on background click
    if (contextMenu) {
      setContextMenu(null)
      return
    }

    // Reset selection
    selectNode(null)
  }

  // Right click - context menu or create node
  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault()

    const target = e.target as HTMLElement
    const nodeElement = target.closest('.node-container')

    if (nodeElement) {
      // Click on node - context menu
      const nodeId = nodeElement.getAttribute('data-node-id')
      setContextMenu({ x: e.clientX, y: e.clientY, nodeId: nodeId || undefined })
    } else if (e.target === containerRef.current) {
      // Click on background - create node
      const rect = containerRef.current?.getBoundingClientRect()
      if (!rect) return

      const canvasX = (e.clientX - rect.left - pan.x) / zoom
      const canvasY = (e.clientY - rect.top - pan.y) / zoom

      const newNode = addNode({
        title: '',
        type: 'default',
        x: canvasX,
        y: canvasY,
        width: 200,
        height: 60,
        parentId: null,
      })

      selectNode(newNode.id)
    }
  }

  const handleNodeDrag = (nodeId: string, x: number, y: number) => {
    useCanvasStore.getState().updateNode(nodeId, { x, y })
  }

  // Handle + button click
  const handleAddButtonClick = (sourceNodeId: string, clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect) return

    // Convert screen coordinates to canvas coordinates
    const canvasX = (clientX - rect.left - pan.x) / zoom
    const canvasY = (clientY - rect.top - pan.y) / zoom

    const newNode = addNode({
      title: '',
      type: 'default',
      x: canvasX,
      y: canvasY,
      width: 200,
      height: 60,
      parentId: sourceNodeId,
    })

    selectNode(newNode.id)
  }

  // Smooth Bezier curves for connections
  const renderConnection = useCallback((parent: NodeData, child: NodeData) => {
    // Coordinates in canvas space (with transformation)
    const startX = (parent.x + parent.width / 2) * zoom + pan.x
    const startY = (parent.y + parent.height / 2) * zoom + pan.y
    const endX = (child.x + child.width / 2) * zoom + pan.x
    const endY = (child.y + child.height / 2) * zoom + pan.y

    // Control points for Bezier curve
    const dx = Math.abs(endX - startX) * 0.5

    const path = `M ${startX} ${startY} C ${startX + dx} ${startY}, ${endX - dx} ${endY}, ${endX} ${endY}`

    return (
      <path
        key={`${parent.id}-${child.id}`}
        d={path}
        fill="none"
        stroke="#fff"
        strokeWidth="2"
        strokeDasharray="5 5"
        opacity="0.5"
        style={{ vectorEffect: 'non-scaling-stroke' }}
      />
    )
  }, [zoom, pan])
  
  return (
    <div className="relative w-full h-full overflow-hidden bg-background">
      {/* Toolbar */}
      <Toolbar />

      {/* Connection mode indicator */}
      <AnimatePresence>
        {connectionMode && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute top-20 left-1/2 -translate-x-1/2 glass px-4 py-2 rounded-full flex items-center gap-2 z-50"
          >
            <Link className="w-4 h-4 text-green-400" />
            <span className="text-sm">
              {connectionSourceId ? 'Click the second node' : 'Click the first node'}
            </span>
            <button
              onClick={() => {
                useCanvasStore.getState().setConnectionMode(false)
                useCanvasStore.getState().setConnectionSourceId(null)
              }}
              className="ml-2 p-1 hover:bg-white/10 rounded"
              title="Cancel"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M10.5 3.5L3.5 10.5M3.5 3.5L10.5 10.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Canvas */}
      <div
        ref={containerRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        onClick={handleBackgroundClick}
        onContextMenu={handleContextMenu}
      >
        {/* Connection lines - outside transformation, full screen */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible" style={{ zIndex: 0 }}>
          {nodes.map((node: NodeData) => {
            if (!node.parentId) return null
            const parent = nodes.find((n: NodeData) => n.id === node.parentId)
            if (!parent) return null
            return renderConnection(parent, node)
          })}
        </svg>

        {/* Transformed container for nodes */}
        <div
          className="absolute inset-0 origin-top-left pointer-events-none"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            zIndex: 1,
          }}
        >
          {/* Grid pattern */}
          <div
            className="absolute inset-[-5000px] w-[10000px] h-[10000px] opacity-20 pointer-events-none"
            style={{
              backgroundImage: `
                linear-gradient(to right, #262626 1px, transparent 1px),
                linear-gradient(to bottom, #262626 1px, transparent 1px)
              `,
              backgroundSize: '50px 50px',
            }}
          />

          {/* Origin coordinates (0, 0) */}
          <div
            className="absolute w-4 h-4 border-2 border-green-500/50 rounded-full pointer-events-none"
            style={{
              left: '5000px',
              top: '5000px',
              transform: 'translate(-50%, -50%)',
            }}
          />
          <div
            className="absolute w-[10000px] h-px bg-green-500/20 pointer-events-none"
            style={{
              left: 0,
              top: '5000px',
            }}
          />
          <div
            className="absolute w-px h-[10000px] bg-green-500/20 pointer-events-none"
            style={{
              left: '5000px',
              top: 0,
            }}
          />

          {/* Nodes */}
          {nodes.map((node: NodeData) => (
            <Node
              key={node.id}
              node={node}
              isSelected={selectedNodeId === node.id}
              onDrag={handleNodeDrag}
              onAddClick={handleAddButtonClick}
            />
          ))}
        </div>
      </div>

      {/* Context Menu */}
      <AnimatePresence>
        {contextMenu && (
          <ContextMenu
            x={contextMenu.x}
            y={contextMenu.y}
            nodeId={contextMenu.nodeId}
            onClose={() => setContextMenu(null)}
          />
        )}
      </AnimatePresence>
      
      {/* Zoom indicator */}
      <div className="absolute bottom-4 right-4 glass px-3 py-1.5 rounded-lg text-xs text-foreground-muted">
        {Math.round(zoom * 100)}%
      </div>
    </div>
  )
}
