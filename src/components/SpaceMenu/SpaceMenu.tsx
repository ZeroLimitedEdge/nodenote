import { useState } from 'react'
import { motion } from 'framer-motion'
import { useSpaceStore } from '../../store/spaceStore'
import { supabase } from '../../lib/supabase'
import { X, Plus, FolderOpen, Trash2, Edit2 } from 'lucide-react'

interface SpaceMenuProps {
  onClose: () => void
}

export default function SpaceMenu({ onClose }: SpaceMenuProps) {
  const { spaces, activeSpaceId, addSpace, updateSpace, deleteSpace, setActiveSpace } = useSpaceStore()
  const [isCreating, setIsCreating] = useState(false)
  const [newSpaceName, setNewSpaceName] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')

  const handleCreate = () => {
    if (!newSpaceName.trim()) return
    addSpace(newSpaceName.trim())
    setNewSpaceName('')
    setIsCreating(false)
  }

  const handleSelect = (id: string) => {
    setActiveSpace(id)
    onClose()
  }

  const handleEdit = (e: React.MouseEvent, space: { id: string; name: string }) => {
    e.stopPropagation()
    setEditingId(space.id)
    setEditName(space.name)
  }

  const handleSaveEdit = (id: string) => {
    if (editName.trim()) {
      updateSpace(id, { name: editName.trim() })
      // Save to Supabase if authorized
      supabase
        .from('spaces')
        .update({ name: editName.trim(), updated_at: new Date().toISOString() })
        .eq('id', id)
        .then(({ error }) => {
          if (error) console.error('Error updating name:', error)
        })
    }
    setEditingId(null)
  }

  const handleDelete = (id: string) => {
    if (confirm('Delete this space? All nodes will be lost.')) {
      deleteSpace(id)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 20 }}
        className="glass-strong rounded-2xl w-full max-w-lg p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold">Spaces</h2>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Spaces list */}
        <div className="space-y-2 mb-4 max-h-80 overflow-y-auto">
          {spaces.length === 0 ? (
            <div className="text-center py-8 text-foreground-muted text-sm">
              No spaces. Create the first one!
            </div>
          ) : (
            spaces.map((space) => (
              <div
                key={space.id}
                className={`group flex items-center gap-3 p-3 rounded-lg transition-colors ${
                  activeSpaceId === space.id ? 'bg-white/10' : 'hover:bg-white/5'
                }`}
              >
                <FolderOpen className="w-5 h-5 text-foreground-muted flex-shrink-0" />

                {editingId === space.id ? (
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onBlur={() => handleSaveEdit(space.id)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSaveEdit(space.id)}
                    className="flex-1 bg-transparent text-sm text-foreground outline-none"
                    autoFocus
                    onClick={(e) => e.stopPropagation()}
                  />
                ) : (
                  <span
                    className="flex-1 text-sm truncate cursor-pointer"
                    onClick={() => handleSelect(space.id)}
                  >
                    {space.name}
                    {space.nodes && space.nodes.length > 0 && (
                      <span className="ml-2 text-xs text-foreground-muted">
                        ({space.nodes.length} nodes)
                      </span>
                    )}
                  </span>
                )}

                {/* Actions */}
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => handleEdit(e, space)}
                    className="p-1 hover:bg-white/10 rounded transition-colors"
                    title="Rename"
                  >
                    <Edit2 className="w-4 h-4 text-foreground-muted" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      handleDelete(space.id)
                    }}
                    className="p-1 hover:bg-white/10 rounded transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4 text-red-400" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Create new */}
        {isCreating ? (
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newSpaceName}
              onChange={(e) => setNewSpaceName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              placeholder="Space name"
              className="flex-1 bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground outline-none"
              autoFocus
            />
            <button
              onClick={handleCreate}
              className="px-3 py-2 bg-white text-black rounded-lg text-sm font-medium hover:bg-white/90 transition-colors"
            >
              Create
            </button>
            <button
              onClick={() => {
                setIsCreating(false)
                setNewSpaceName('')
              }}
              className="px-3 py-2 hover:bg-white/10 rounded-lg transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={() => setIsCreating(true)}
            className="w-full py-3 border border-dashed border-white/20 rounded-lg text-sm text-foreground-muted hover:border-white/40 hover:text-foreground transition-colors flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Create space
          </button>
        )}
      </motion.div>
    </motion.div>
  )
}
