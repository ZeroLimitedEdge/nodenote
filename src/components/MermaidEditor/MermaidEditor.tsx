import { useState } from 'react'
import { motion } from 'framer-motion'
import { X, Check } from 'lucide-react'
import { useCanvasStore } from '../../store/canvasStore'

interface MermaidEditorProps {
  onClose: () => void
}

export default function MermaidEditor({ onClose }: MermaidEditorProps) {
  const [code, setCode] = useState('graph TD\n  A --> B\n  B --> C\n  B --> D')
  const { addNode } = useCanvasStore()

  // Simple mermaid diagram parser
  const parseMermaid = (mermaidCode: string) => {
    const lines = mermaidCode.split('\n')
    const nodes: Array<{ id: string; label: string }> = []
    const edges: Array<{ from: string; to: string }> = []
    
    const nodeMap = new Map<string, { x: number; y: number }>()
    const levelNodes = new Map<number, string[]>()
    
    lines.forEach((line) => {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('graph') || trimmed.startsWith('%%')) return

      // Parse connections: A --> B, A --- B, etc.
      const edgeMatch = trimmed.match(/(\w+)\s*(-+>|-+)\s*(\w+)/)
      if (edgeMatch) {
        const [, from, , to] = edgeMatch
        edges.push({ from, to })

        // Add nodes if they don't exist yet
        if (!nodes.find((n) => n.id === from)) {
          nodes.push({ id: from, label: from })
        }
        if (!nodes.find((n) => n.id === to)) {
          nodes.push({ id: to, label: to })
        }
      } else {
        // Parse node definition: A[Label] or A((Label))
        const nodeMatch = trimmed.match(/(\w+)(?:\[([^\]]+)\]|\(([^\)]+)\)|\{([^\}]+)\})?/)
        if (nodeMatch) {
          const [, id, , label1, label2] = nodeMatch
          const label = label1 || label2 || id
          if (!nodes.find((n) => n.id === id)) {
            nodes.push({ id, label })
          }
        }
      }
    })

    // Calculate node positions
    const nodeWidth = 200
    const horizontalGap = 50
    const verticalGap = 100

    // BFS for level detection
    const levels = new Map<string, number>()
    const queue: Array<{ id: string; level: number }> = []

    // Find root nodes (no incoming connections)
    const hasIncoming = new Set(edges.map((e) => e.to))
    const rootNodes = nodes.filter((n) => !hasIncoming.has(n.id))

    rootNodes.forEach((n) => {
      queue.push({ id: n.id, level: 0 })
      levels.set(n.id, 0)
    })

    // If no roots, take first node
    if (queue.length === 0 && nodes.length > 0) {
      queue.push({ id: nodes[0].id, level: 0 })
      levels.set(nodes[0].id, 0)
    }

    while (queue.length > 0) {
      const { id, level } = queue.shift()!
      const children = edges.filter((e) => e.from === id).map((e) => e.to)

      children.forEach((childId) => {
        if (!levels.has(childId)) {
          levels.set(childId, level + 1)
          queue.push({ id: childId, level: level + 1 })
        }
      })
    }

    // Group nodes by level
    nodes.forEach((n) => {
      const level = levels.get(n.id) || 0
      if (!levelNodes.has(level)) {
        levelNodes.set(level, [])
      }
      levelNodes.get(level)!.push(n.id)
    })

    // Calculate coordinates
    levelNodes.forEach((nodeIds, level) => {
      const levelWidth = nodeIds.length * (nodeWidth + horizontalGap)
      const startX = -levelWidth / 2

      nodeIds.forEach((nodeId, index) => {
        nodeMap.set(nodeId, {
          x: startX + index * (nodeWidth + horizontalGap),
          y: level * verticalGap,
        })
      })
    })

    return { nodes, edges, nodeMap }
  }

  const handleConvert = () => {
    const { nodes: mermaidNodes, edges, nodeMap } = parseMermaid(code)

    // Create nodes in center of canvas
    const centerX = -useCanvasStore.getState().pan.x + window.innerWidth / 2
    const centerY = -useCanvasStore.getState().pan.y + window.innerHeight / 2

    const createdNodes = new Map<string, string>()

    mermaidNodes.forEach((node) => {
      const pos = nodeMap.get(node.id) || { x: 0, y: 0 }
      const newNode = {
        title: node.label,
        type: 'default' as const,
        x: centerX + pos.x - 100,
        y: centerY + pos.y - 30,
        width: 200,
        height: 60,
        parentId: null,
      }

      const addedNode = addNode(newNode)
      createdNodes.set(node.id, addedNode.id)
    })

    // Set connections
    edges.forEach((edge) => {
      const childId = createdNodes.get(edge.to)
      const parentId = createdNodes.get(edge.from)

      if (childId && parentId) {
        useCanvasStore.getState().updateNode(childId, { parentId })
      }
    })

    onClose()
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
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="glass-strong rounded-2xl w-full max-w-2xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Mermaid Diagram</h2>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mb-4">
          <label className="block text-xs text-foreground-muted mb-2">
            Enter Mermaid code (graph TD, flowchart, etc.)
          </label>
          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="w-full h-64 bg-black/50 border border-white/10 rounded-lg p-4 font-mono text-sm text-foreground outline-none resize-none"
            placeholder="graph TD&#10;  A --> B&#10;  B --> C"
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="text-xs text-foreground-muted">
            <p>Example:</p>
            <code className="text-[10px] opacity-60">graph TD{'\n'}  A --&gt; B{'\n'}  B --&gt; C</code>
          </div>
          <button
            onClick={handleConvert}
            className="flex items-center gap-2 px-4 py-2 bg-white text-black rounded-lg text-sm font-medium hover:bg-white/90 transition-colors"
          >
            <Check className="w-4 h-4" />
            Create nodes
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}
