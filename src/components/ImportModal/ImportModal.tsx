import { useState, useRef } from 'react'
import { motion } from 'framer-motion'
import { X, Upload, FolderPlus, FolderDown } from 'lucide-react'

interface ImportModalProps {
  isOpen: boolean
  hasActiveSpace: boolean
  onClose: () => void
  onImport: (file: File, toNewSpace: boolean, spaceName?: string) => void
}

export default function ImportModal({ isOpen, hasActiveSpace, onClose, onImport }: ImportModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [importToNew, setImportToNew] = useState(true)
  const [spaceName, setSpaceName] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setSelectedFile(file)
    }
  }

  const handleImport = () => {
    if (selectedFile) {
      onImport(selectedFile, importToNew, importToNew ? spaceName : undefined)
      setSelectedFile(null)
      setSpaceName('')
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
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-500/20 rounded-lg">
              <Upload className="w-5 h-5 text-blue-400" />
            </div>
            <h2 className="text-lg font-semibold">Import Space</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          {/* File selection */}
          <div>
            <label className="block text-xs text-foreground-muted mb-2">
              File to import
            </label>
            <button
              onClick={() => fileInputRef.current?.click()}
              className={`w-full py-3 border-2 border-dashed rounded-lg transition-colors flex items-center justify-center gap-2 ${
                selectedFile
                  ? 'border-green-500/50 bg-green-500/10 text-green-400'
                  : 'border-white/20 hover:border-white/40'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={handleFileSelect}
                className="hidden"
              />
              <Upload className="w-4 h-4" />
              {selectedFile ? selectedFile.name : 'Select JSON file'}
            </button>
          </div>

          {/* Where to import */}
          <div>
            <label className="block text-xs text-foreground-muted mb-2">
              Where to import
            </label>
            <div className="space-y-2">
              <label
                className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                  importToNew
                    ? 'border-blue-500/50 bg-blue-500/10'
                    : 'border-white/10 hover:border-white/20'
                }`}
              >
                <input
                  type="radio"
                  checked={importToNew}
                  onChange={() => setImportToNew(true)}
                  className="w-4 h-4 accent-blue-500"
                />
                <FolderPlus className="w-4 h-4 text-foreground-muted" />
                <span className="text-sm flex-1">To new space</span>
              </label>

              <label
                className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                  !importToNew
                    ? 'border-blue-500/50 bg-blue-500/10'
                    : 'border-white/10 hover:border-white/20'
                } ${!hasActiveSpace ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <input
                  type="radio"
                  checked={!importToNew}
                  onChange={() => setImportToNew(false)}
                  className="w-4 h-4 accent-blue-500"
                  disabled={!hasActiveSpace}
                />
                <FolderDown className="w-4 h-4 text-foreground-muted" />
                <span className="text-sm flex-1">To current space</span>
              </label>
            </div>
          </div>

          {/* New space name */}
          {importToNew && (
            <div>
              <label className="block text-xs text-foreground-muted mb-2">
                New space name
              </label>
              <input
                type="text"
                value={spaceName}
                onChange={(e) => setSpaceName(e.target.value)}
                placeholder="Enter name..."
                className="w-full px-4 py-2.5 bg-black/30 border border-white/10 rounded-lg text-sm text-foreground outline-none focus:border-white/20 transition-colors"
              />
            </div>
          )}

          {/* Buttons */}
          <div className="flex gap-2 pt-2">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2.5 hover:bg-white/10 rounded-lg text-sm transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleImport}
              disabled={!selectedFile || (importToNew && !spaceName.trim())}
              className="flex-1 px-4 py-2.5 bg-blue-500 text-black rounded-lg text-sm font-medium hover:bg-blue-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Import
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
