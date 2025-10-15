export interface RemoteLearningPathStepBlock {
  id: number
  order: number
  block_type: 'text' | 'image'
  text?: string
  image?: string | null
  caption: string
  created_at: string
  updated_at: string
}

export interface RemoteLearningPathStep {
  id: number
  title: string
  order: number
  blocks: RemoteLearningPathStepBlock[]
  created_at: string
  updated_at: string
}

export interface RemoteLearningPath {
  id: number
  title: string
  description: string
  is_public: boolean
  owner: number | null
  steps: RemoteLearningPathStep[]
  created_at: string
  updated_at: string
}

export interface EditorLearningPathStepBlock {
  id: string
  remoteId: number | null
  order: number
  blockType: 'text' | 'image'
  text?: string
  image?: string | null
  caption: string
  isExpanded?: boolean
}

export interface EditorLearningPathStep {
  id: string
  remoteId: number | null
  title: string
  order: number
  blocks: EditorLearningPathStepBlock[]
  isExpanded?: boolean
}

export interface EditorLearningPath {
  id: string
  remoteId: number | null
  ownerId: number | null
  title: string
  description: string
  isPublic: boolean
  steps: EditorLearningPathStep[]
  updatedAt: string
}
