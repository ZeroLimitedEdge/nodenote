import { useState } from 'react'
import { motion } from 'framer-motion'
import { X, Save, Folder } from 'lucide-react'

interface SaveSpaceModalProps {
  isOpen: boolean
  spaceName: string
  onClose: () => void
  onSave: (name: string) => void
}

export default function SaveSpaceModal({ isOpen, spaceName, onClose, onSave }: SaveSpaceModalProps) {
  const [inputValue, setInputValue] = useState(spaceName || '')

  const handleSave = () => {
    if (inputValue.trim()) {
      onSave(inputValue.trim())
      setInputValue('')
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSave()
    } else if (e.key === 'Escape') {
      onClose()
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="glass-strong rounded-2xl w-full max-w-md p-6 z-10"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-500/20 rounded-lg">
              <Save className="w-5 h-5 text-green-400" />
            </div>
            <h2 className="text-lg font-semibold">
              {spaceName ? 'Save Space' : 'Create Space'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs text-foreground-muted mb-2">
              Space name
            </label>
            <div className="relative">
              <Folder className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground-muted" />
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Enter name..."
                className="w-full pl-10 pr-4 py-2.5 bg-black/30 border border-white/10 rounded-lg text-sm text-foreground outline-none focus:border-white/20 transition-colors"
                autoFocus
              />
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2.5 hover:bg-white/10 rounded-lg text-sm transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={!inputValue.trim()}
              className="flex-1 px-4 py-2.5 bg-green-500 text-black rounded-lg text-sm font-medium hover:bg-green-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Save
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
