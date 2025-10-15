import { reactive, ref, toRaw } from 'vue'
import type { Ref } from 'vue'
import type {
  EditorLearningPath,
  EditorLearningPathStep,
  EditorLearningPathStepBlock
} from '../types'
import { createLocalId } from '../utils/ids'

const STEP_PREFIX = 'editor-step-'
const BLOCK_PREFIX = 'editor-block-'

function clonePath(path: EditorLearningPath): EditorLearningPath {
  const source = toRaw(path)
  return JSON.parse(JSON.stringify(source)) as EditorLearningPath
}

function ensureOrdering(path: EditorLearningPath) {
  path.steps.forEach((step, stepIndex) => {
    step.order = stepIndex + 1
    step.blocks.forEach((block, blockIndex) => {
      block.order = blockIndex + 1
    })
  })
}

function createDefaultBlock(type: 'text' | 'image'): EditorLearningPathStepBlock {
  return {
    id: `${BLOCK_PREFIX}${createLocalId()}`,
    remoteId: null,
    order: 1,
    blockType: type,
    text: type === 'text' ? '' : '',
    image: type === 'image' ? '' : null,
    caption: '',
    isExpanded: true
  }
}

function createDefaultStep(index: number): EditorLearningPathStep {
  return {
    id: `${STEP_PREFIX}${createLocalId()}`,
    remoteId: null,
    title: `Step ${index + 1}`,
    order: index + 1,
    blocks: [createDefaultBlock('text')],
    isExpanded: true
  }
}

export interface PathEditorHandle {
  draft: EditorLearningPath
  dirty: Ref<boolean>
  updateBasics: (
    patch: Partial<Pick<EditorLearningPath, 'title' | 'description' | 'isPublic'>>
  ) => void
  addStep: () => void
  removeStep: (stepId: string) => void
  moveStep: (stepId: string, direction: 'up' | 'down') => void
  toggleStep: (stepId: string) => void
  addBlock: (stepId: string, type: 'text' | 'image') => void
  removeBlock: (stepId: string, blockId: string) => void
  moveBlock: (stepId: string, blockId: string, direction: 'up' | 'down') => void
  changeBlockType: (stepId: string, blockId: string, type: 'text' | 'image') => void
  markDirty: () => void
  reset: (path: EditorLearningPath) => void
}

export function usePathEditor(initial: EditorLearningPath): PathEditorHandle {
  const draft = reactive(clonePath(initial)) as EditorLearningPath
  const dirty = ref(false)

  function markDirty() {
    dirty.value = true
    draft.updatedAt = new Date().toISOString()
  }

  function updateBasics(patch: Partial<Pick<EditorLearningPath, 'title' | 'description' | 'isPublic'>>) {
    Object.assign(draft, patch)
    markDirty()
  }

  function addStep() {
    draft.steps.push(createDefaultStep(draft.steps.length))
    ensureOrdering(draft)
    markDirty()
  }

  function removeStep(stepId: string) {
    const index = draft.steps.findIndex((step) => step.id === stepId)
    if (index !== -1) {
      draft.steps.splice(index, 1)
      ensureOrdering(draft)
      markDirty()
    }
  }

  function moveStep(stepId: string, direction: 'up' | 'down') {
    const index = draft.steps.findIndex((step) => step.id === stepId)
    if (index === -1) return
    const swapWith = direction === 'up' ? index - 1 : index + 1
    if (swapWith < 0 || swapWith >= draft.steps.length) return
    const current = draft.steps[index]
    const neighbour = draft.steps[swapWith]
    if (!current || !neighbour) {
      return
    }
    draft.steps[index] = neighbour
    draft.steps[swapWith] = current
    ensureOrdering(draft)
    markDirty()
  }

  function toggleStep(stepId: string) {
    const step = draft.steps.find((item) => item.id === stepId)
    if (step) {
      step.isExpanded = !step.isExpanded
    }
  }

  function addBlock(stepId: string, type: 'text' | 'image') {
    const step = draft.steps.find((item) => item.id === stepId)
    if (!step) return
    const block = createDefaultBlock(type)
    block.order = step.blocks.length + 1
    step.blocks.push(block)
    markDirty()
  }

  function removeBlock(stepId: string, blockId: string) {
    const step = draft.steps.find((item) => item.id === stepId)
    if (!step) return
    const index = step.blocks.findIndex((block) => block.id === blockId)
    if (index !== -1) {
      step.blocks.splice(index, 1)
      step.blocks.forEach((block, idx) => {
        block.order = idx + 1
      })
      markDirty()
    }
  }

  function moveBlock(stepId: string, blockId: string, direction: 'up' | 'down') {
    const step = draft.steps.find((item) => item.id === stepId)
    if (!step) return
    const index = step.blocks.findIndex((block) => block.id === blockId)
    if (index === -1) return
    const swapWith = direction === 'up' ? index - 1 : index + 1
    if (swapWith < 0 || swapWith >= step.blocks.length) return
    const current = step.blocks[index]
    const neighbour = step.blocks[swapWith]
    if (!current || !neighbour) {
      return
    }
    step.blocks[index] = neighbour
    step.blocks[swapWith] = current
    step.blocks.forEach((block, idx) => {
      block.order = idx + 1
    })
    markDirty()
  }

  function changeBlockType(stepId: string, blockId: string, type: 'text' | 'image') {
    const step = draft.steps.find((item) => item.id === stepId)
    if (!step) return
    const block = step.blocks.find((item) => item.id === blockId)
    if (!block) return
    if (block.blockType === type) return
    block.blockType = type
    if (type === 'text') {
      block.text = block.text ?? ''
      block.image = null
    } else {
      block.image = typeof block.image === 'string' ? block.image : ''
    }
    markDirty()
  }

  function reset(path: EditorLearningPath) {
    const next = clonePath(path)
    draft.id = next.id
    draft.remoteId = next.remoteId
    draft.ownerId = next.ownerId
    draft.title = next.title
    draft.description = next.description
    draft.isPublic = next.isPublic
    draft.steps.splice(0, draft.steps.length, ...next.steps)
    draft.updatedAt = next.updatedAt
    dirty.value = false
  }

  const handle: PathEditorHandle = {
    draft,
    dirty,
    updateBasics,
    addStep,
    removeStep,
    moveStep,
    toggleStep,
    addBlock,
    removeBlock,
    moveBlock,
    changeBlockType,
    markDirty,
    reset
  }

  return handle
}
