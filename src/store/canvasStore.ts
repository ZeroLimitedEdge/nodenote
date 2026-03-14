import { create } from 'zustand'
import type { NodeData, CanvasState } from '../types'

interface CanvasStore extends CanvasState {
  // Node actions
  addNode: (node: Omit<NodeData, 'id' | 'createdAt' | 'updatedAt'>) => NodeData
  updateNode: (id: string, updates: Partial<NodeData>) => void
  deleteNode: (id: string) => void
  selectNode: (id: string | null) => void
  
  // Canvas actions
  setZoom: (zoom: number) => void
  setPan: (pan: { x: number; y: number }) => void
  setNodes: (nodes: NodeData[]) => void
  
  // Connection mode
  connectionMode: boolean
  setConnectionMode: (enabled: boolean) => void
  connectionSourceId: string | null
  setConnectionSourceId: (id: string | null) => void
  connectNodes: (sourceId: string, targetId: string) => void
  
  // Utilities
  getChildren: (parentId: string) => NodeData[]
  getParent: (childId: string) => NodeData | null
}

export const useCanvasStore = create<CanvasStore>((set, get) => ({
  nodes: [],
  selectedNodeId: null,
  zoom: 1,
  pan: { x: 0, y: 0 },
  connectionMode: false,
  connectionSourceId: null,

  addNode: (node) => {
    const newNode: NodeData = {
      ...node,
      id: crypto.randomUUID(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
    set((state) => ({
      nodes: [...state.nodes, newNode],
    }))
    return newNode
  },
  
  updateNode: (id, updates) => {
    set((state) => ({
      nodes: state.nodes.map((node) =>
        node.id === id
          ? { ...node, ...updates, updatedAt: Date.now() }
          : node
      ),
    }))
  },
  
  deleteNode: (id) => {
    const deleteRecursive = (nodeId: string, nodes: NodeData[]): NodeData[] => {
      const children = nodes.filter((n) => n.parentId === nodeId)
      const remaining = nodes.filter((n) => n.id !== nodeId && n.parentId !== nodeId)
      
      children.forEach((child) => {
        const result = deleteRecursive(child.id, remaining)
        result.forEach((n) => {
          const idx = remaining.findIndex((r) => r.id === n.id)
          if (idx !== -1) remaining[idx] = n
        })
      })
      
      return remaining.filter((n) => n.id !== nodeId)
    }
    
    set((state) => ({
      nodes: deleteRecursive(id, state.nodes),
      selectedNodeId: state.selectedNodeId === id ? null : state.selectedNodeId,
    }))
  },
  
  selectNode: (id) => {
    set({ selectedNodeId: id })
  },
  
  setZoom: (zoom) => {
    set({ zoom: Math.max(0.1, Math.min(3, zoom)) })
  },
  
  setPan: (pan) => {
    set({ pan })
  },
  
  setNodes: (nodes) => {
    set({ nodes })
  },
  
  getChildren: (parentId) => {
    return get().nodes.filter((node) => node.parentId === parentId)
  },
  
  getParent: (childId: string) => {
    const node = get().nodes.find((n) => n.id === childId)
    if (!node?.parentId) return null
    return get().nodes.find((n) => n.id === node.parentId) || null
  },

  setConnectionMode: (enabled) => {
    set({ connectionMode: enabled, connectionSourceId: null })
  },

  setConnectionSourceId: (id) => {
    set({ connectionSourceId: id })
  },

  connectNodes: (sourceId, targetId) => {
    get().updateNode(targetId, { parentId: sourceId })
    set({ connectionMode: false, connectionSourceId: null })
  },
}))
