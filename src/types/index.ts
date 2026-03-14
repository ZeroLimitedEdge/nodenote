// Types for nodes and application

export type NodeType = 'default' | 'mermaid' | 'group' | 'photo' | 'note'

export interface NodeStyle {
  bold?: boolean
  italic?: boolean
  color?: string
  backgroundColor?: string
  fontSize?: 'sm' | 'md' | 'lg'
}

export interface NodeData {
  id: string
  title: string
  content?: string
  imageUrl?: string
  type: NodeType
  style?: NodeStyle
  x: number
  y: number
  width: number
  height: number
  parentId: string | null
  mermaidCode?: string
  createdAt: number
  updatedAt: number
}

export interface CanvasState {
  nodes: NodeData[]
  selectedNodeId: string | null
  zoom: number
  pan: { x: number; y: number }
}

export interface Space {
  id: string
  name: string
  createdAt: number
  updatedAt: number
}

export interface User {
  id: string
  email: string
}
