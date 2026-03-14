import { create } from 'zustand'
import type { NodeData } from '../types'

interface SpaceData {
  id: string
  name: string
  nodes: NodeData[]
  createdAt: number
  updatedAt: number
}

interface SpaceStore {
  spaces: SpaceData[]
  activeSpaceId: string | null
  
  // Actions
  addSpace: (name: string) => SpaceData
  updateSpace: (id: string, updates: Partial<SpaceData>) => void
  deleteSpace: (id: string) => void
  setActiveSpace: (id: string | null) => void
  setSpaces: (spaces: SpaceData[]) => void
  updateSpaceNodes: (spaceId: string, nodes: NodeData[]) => void
}

export const useSpaceStore = create<SpaceStore>((set) => ({
  spaces: [],
  activeSpaceId: null,
  
  addSpace: (name) => {
    const newSpace: SpaceData = {
      id: crypto.randomUUID(),
      name,
      nodes: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
    set((state) => ({
      spaces: [...state.spaces, newSpace],
    }))
    return newSpace
  },
  
  updateSpace: (id, updates) => {
    set((state) => ({
      spaces: state.spaces.map((space) =>
        space.id === id
          ? { ...space, ...updates, updatedAt: Date.now() }
          : space
      ),
    }))
  },
  
  deleteSpace: (id) => {
    set((state) => ({
      spaces: state.spaces.filter((space) => space.id !== id),
      activeSpaceId: state.activeSpaceId === id ? null : state.activeSpaceId,
    }))
  },
  
  setActiveSpace: (id) => {
    set({ activeSpaceId: id })
  },
  
  setSpaces: (spaces) => {
    set({ spaces })
  },
  
  updateSpaceNodes: (spaceId, nodes) => {
    set((state) => ({
      spaces: state.spaces.map((space) =>
        space.id === spaceId
          ? { ...space, nodes, updatedAt: Date.now() }
          : space
      ),
    }))
  },
}))
