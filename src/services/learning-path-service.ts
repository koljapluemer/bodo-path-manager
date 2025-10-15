import { apiRequest } from './api-client'
import type {
  EditorLearningPath,
  EditorLearningPathStep,
  EditorLearningPathStepBlock,
  RemoteLearningPath,
  RemoteLearningPathStep,
  RemoteLearningPathStepBlock
} from '../types'

const STEP_ID_PREFIX = 'local-step-'
const BLOCK_ID_PREFIX = 'local-block-'

function stepBlockFromRemote(block: RemoteLearningPathStepBlock): EditorLearningPathStepBlock {
  return {
    id: `${BLOCK_ID_PREFIX}${block.id}`,
    remoteId: block.id,
    order: block.order,
    blockType: block.block_type,
    text: block.text,
    image: block.image,
    caption: block.caption
  }
}

function stepFromRemote(step: RemoteLearningPathStep): EditorLearningPathStep {
  return {
    id: `${STEP_ID_PREFIX}${step.id}`,
    remoteId: step.id,
    title: step.title,
    order: step.order,
    blocks: step.blocks.map(stepBlockFromRemote)
  }
}

function remoteToEditor(path: RemoteLearningPath): EditorLearningPath {
  return {
    id: path.id.toString(),
    remoteId: path.id,
    ownerId: path.owner ?? null,
    title: path.title,
    description: path.description,
    isPublic: path.is_public,
    steps: path.steps.map(stepFromRemote),
    updatedAt: path.updated_at
  }
}

function ensureStepOrder(steps: EditorLearningPathStep[]) {
  steps.forEach((step, stepIndex) => {
    step.order = stepIndex + 1
    step.blocks.forEach((block, blockIndex) => {
      block.order = blockIndex + 1
    })
  })
}

type RemoteStepBlockInput = {
  id?: number
  order: number
  block_type: 'text' | 'image'
  text?: string
  image?: string | null
  caption: string
}

type RemoteStepInput = {
  id?: number
  title: string
  order: number
  blocks: RemoteStepBlockInput[]
}

type RemoteLearningPathInput = {
  title: string
  description: string
  is_public: boolean
  steps?: RemoteStepInput[]
}

function serialiseBlock(block: EditorLearningPathStepBlock): RemoteStepBlockInput {
  const payload: RemoteStepBlockInput = {
    id: block.remoteId ?? undefined,
    block_type: block.blockType,
    order: block.order,
    caption: block.caption
  }

  if (block.blockType === 'text') {
    payload.text = block.text ?? ''
  }

  if (block.blockType === 'image') {
    payload.image = block.image ?? null
  }

  return payload
}

function serialiseStep(step: EditorLearningPathStep): RemoteStepInput {
  return {
    id: step.remoteId ?? undefined,
    title: step.title,
    order: step.order,
    blocks: step.blocks.map(serialiseBlock)
  }
}

function buildStepsPayload(path: EditorLearningPath) {
  ensureStepOrder(path.steps)
  return path.steps.map(serialiseStep)
}

export async function fetchPaths(): Promise<EditorLearningPath[]> {
  const remotePaths = await apiRequest<RemoteLearningPath[]>({
    path: '/learning-paths/'
  })

  return remotePaths
    .map(remoteToEditor)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export async function fetchPathById(id: number | string): Promise<EditorLearningPath> {
  const remotePath = await apiRequest<RemoteLearningPath>({
    path: `/learning-paths/${id}/`
  })
  return remoteToEditor(remotePath)
}

export interface CreatePathOptions {
  title?: string
  description?: string
  isPublic?: boolean
}

export async function createPath(options: CreatePathOptions = {}): Promise<EditorLearningPath> {
  const payload: RemoteLearningPathInput = {
    title: options.title ?? 'Untitled path',
    description: options.description ?? '',
    is_public: options.isPublic ?? false
  }

  const created = await apiRequest<RemoteLearningPath>({
    path: '/learning-paths/',
    method: 'POST',
    body: payload
  })
  return remoteToEditor(created)
}

export async function updatePath(path: EditorLearningPath): Promise<EditorLearningPath> {
  if (!path.remoteId) {
    throw new Error('Cannot update path without a remote id.')
  }
  const payload: RemoteLearningPathInput = {
    title: path.title,
    description: path.description,
    is_public: path.isPublic,
    steps: buildStepsPayload(path)
  }

  const updated = await apiRequest<RemoteLearningPath>({
    path: `/learning-paths/${path.remoteId}/`,
    method: 'PUT',
    body: payload
  })
  return remoteToEditor(updated)
}

export async function deletePath(remoteId: number) {
  await apiRequest<void>({
    path: `/learning-paths/${remoteId}/`,
    method: 'DELETE'
  })
}
