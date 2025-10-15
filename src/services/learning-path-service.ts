import { apiRequest } from './api-client'
import { getDatabase, LearningPathDoc } from '../db'
import {
  EditorLearningPath,
  EditorLearningPathStep,
  EditorLearningPathStepBlock,
  RemoteLearningPath,
  RemoteLearningPathStep,
  RemoteLearningPathStepBlock
} from '../types'
import { createLocalId } from '../utils/ids'

function stepBlockFromRemote(
  block: RemoteLearningPathStepBlock
): EditorLearningPathStepBlock {
  return {
    id: block.id.toString(),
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
    id: step.id.toString(),
    remoteId: step.id,
    title: step.title,
    order: step.order,
    blocks: step.blocks.map(stepBlockFromRemote)
  }
}

function docFromRemote(
  path: RemoteLearningPath,
  ownerId: number
): LearningPathDoc {
  return {
    id: path.id.toString(),
    remoteId: path.id,
    ownerId,
    title: path.title,
    description: path.description,
    isPublic: path.is_public,
    steps: path.steps.map(stepFromRemote),
    pendingSync: false,
    updatedAt: path.updated_at
  }
}

function serialiseBlockForRemote(block: EditorLearningPathStepBlock) {
  const payload: Partial<RemoteLearningPathStepBlock> & {
    block_type: 'text' | 'image'
  } = {
    block_type: block.blockType,
    order: block.order,
    caption: block.caption
  }
  if (block.remoteId) {
    payload.id = block.remoteId
  }
  if (block.blockType === 'text') {
    payload.text = block.text ?? ''
  }
  if (block.blockType === 'image') {
    payload.image = block.image ?? null
    payload.caption = block.caption ?? ''
  }
  return payload
}

function serialiseStepForRemote(step: EditorLearningPathStep) {
  const payload: Partial<RemoteLearningPathStep> = {
    title: step.title,
    order: step.order,
    blocks: step.blocks.map(serialiseBlockForRemote)
  }
  if (step.remoteId) {
    payload.id = step.remoteId
  }
  return payload
}

function serialiseDocForRemote(path: LearningPathDoc) {
  return {
    title: path.title,
    description: path.description,
    is_public: path.isPublic,
    steps: path.steps.map(serialiseStepForRemote)
  }
}

export function docToEditor(doc: LearningPathDoc): EditorLearningPath {
  return {
    id: doc.id,
    remoteId: doc.remoteId,
    ownerId: doc.ownerId,
    title: doc.title,
    description: doc.description,
    isPublic: doc.isPublic,
    steps: doc.steps.map((step) => ({
      ...step,
      blocks: step.blocks.map((block) => ({ ...block }))
    })),
    pendingSync: doc.pendingSync,
    updatedAt: doc.updatedAt
  }
}

async function getCollection() {
  const db = await getDatabase()
  return db.collections.learning_paths
}

export async function listLocalPaths(ownerId: number) {
  const collection = await getCollection()
  const docs = await collection
    .find({
      selector: { ownerId }
    })
    .exec()

  return docs
    .map((doc) => doc.toJSON() as LearningPathDoc)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export function createEmptyPath(ownerId: number): LearningPathDoc {
  return {
    id: createLocalId(),
    remoteId: null,
    ownerId,
    title: 'Untitled path',
    description: '',
    isPublic: false,
    steps: [],
    pendingSync: true,
    updatedAt: new Date().toISOString()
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

export async function savePath(doc: LearningPathDoc) {
  ensureStepOrder(doc.steps)
  const collection = await getCollection()
  await collection.upsert({
    ...doc,
    updatedAt: new Date().toISOString(),
    pendingSync: true
  })
}

export async function deletePath(doc: LearningPathDoc) {
  const collection = await getCollection()
  const existing = await collection.findOne(doc.id).exec()
  if (existing) {
    await existing.remove()
  }
  if (doc.remoteId) {
    await apiRequest<void>({
      path: `/learning-paths/${doc.remoteId}/`,
      method: 'DELETE'
    }).catch((error) => {
      console.warn('Failed to delete remote path', error)
    })
  }
}

async function pushDoc(doc: LearningPathDoc) {
  const payload = serialiseDocForRemote(doc)
  if (doc.remoteId) {
    const updated = await apiRequest<RemoteLearningPath>({
      path: `/learning-paths/${doc.remoteId}/`,
      method: 'PUT',
      body: payload
    })
    return updated
  }
  const created = await apiRequest<RemoteLearningPath>({
    path: '/learning-paths/',
    method: 'POST',
    body: payload
  })
  return created
}

export async function syncPaths(ownerId: number) {
  const collection = await getCollection()
  const pendingDocs = await collection
    .find({ selector: { pendingSync: true, ownerId } })
    .exec()

  for (const doc of pendingDocs) {
    try {
      const remote = await pushDoc(doc.toJSON() as LearningPathDoc)
      const updatedDoc = docFromRemote(remote, ownerId)
      await collection.upsert(updatedDoc)
    } catch (error) {
      console.error('Failed to push doc', doc.id, error)
    }
  }

  let remotePaths: RemoteLearningPath[] = []
  try {
    remotePaths = await apiRequest<RemoteLearningPath[]>({
      path: '/learning-paths/'
    })
  } catch (error) {
    console.error('Failed to fetch remote paths', error)
    return
  }

  const remoteIds = new Set<number>()

  for (const remote of remotePaths) {
    remoteIds.add(remote.id)
    const doc = docFromRemote(remote, ownerId)
    await collection.upsert(doc)
  }

  const existingDocs = await collection.find({ selector: { ownerId } }).exec()
  for (const doc of existingDocs) {
    const data = doc.toJSON() as LearningPathDoc
    if (data.remoteId && !remoteIds.has(data.remoteId) && !data.pendingSync) {
      await doc.remove()
    }
  }
}
