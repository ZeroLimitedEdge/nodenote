import { motion } from 'framer-motion'
import { useCanvasStore } from '../../store/canvasStore'
import { X, Link, Trash2 } from 'lucide-react'

interface ContextMenuProps {
  x: number
  y: number
  nodeId?: string
  onClose: () => void
}

export default function ContextMenu({ x, y, nodeId, onClose }: ContextMenuProps) {
  const { deleteNode, setConnectionMode, connectionMode, connectionSourceId, setConnectionSourceId } = useCanvasStore()
  
  const handleStartConnection = () => {
    if (nodeId) {
      setConnectionMode(true)
      setConnectionSourceId(nodeId)
    }
    onClose()
  }
  
  const handleDelete = () => {
    if (nodeId) {
      deleteNode(nodeId)
    }
    onClose()
  }
  
  return (
    <>
      {/* Background overlay */}
      <div
        className="fixed inset-0 z-40"
        onClick={onClose}
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.1 }}
        className="context-menu fixed glass-strong rounded-xl p-2 z-50 min-w-[180px]"
        style={{
          left: Math.min(x, window.innerWidth - 200),
          top: Math.min(y, window.innerHeight - 200),
        }}
      >
        <div className="flex items-center justify-between mb-2 pb-2 border-b border-white/10">
          <span className="text-xs text-foreground-muted">
            {nodeId ? 'Node' : 'Space'}
          </span>
          <button onClick={onClose} className="p-1 hover:bg-white/10 rounded">
            <X className="w-3 h-3" />
          </button>
        </div>

        {nodeId ? (
          // Node context menu
          <>
            <button
              onClick={handleStartConnection}
              className={`w-full flex items-center gap-2 px-3 py-2 hover:bg-white/10 rounded-lg text-sm ${
                connectionMode && connectionSourceId === nodeId ? 'bg-green-500/20 text-green-400' : ''
              }`}
            >
              <Link className="w-4 h-4" />
              {connectionMode && connectionSourceId === nodeId ? 'Connecting...' : 'Create connection'}
            </button>

            <button
              onClick={handleDelete}
              className="w-full flex items-center gap-2 px-3 py-2 hover:bg-white/10 rounded-lg text-sm text-red-400"
            >
              <Trash2 className="w-4 h-4" />
              Delete
            </button>
          </>
        ) : (
          // Background context menu
          <div className="text-xs text-foreground-muted px-3 py-2">
            Click on background to create a node
          </div>
        )}
      </motion.div>
    </>
  )
}
