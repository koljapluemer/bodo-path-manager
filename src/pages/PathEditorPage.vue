<script setup lang="ts">
import { computed, onMounted, shallowRef, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, Loader2, Plus, Save } from 'lucide-vue-next'
import AuthenticatedLayout from '../layouts/AuthenticatedLayout.vue'
import StepEditorCard from '../components/path/StepEditorCard.vue'
import { useAuthStore } from '../stores'
import { usePathEditor, type PathEditorHandle } from '../composables/usePathEditor'
import { fetchPathById, updatePath as updatePathService } from '../services/learning-path-service'
import type { EditorLearningPath } from '../types'

const route = useRoute()
const router = useRouter()
const pathId = route.params.id as string

const authStore = useAuthStore()

const editorRef = shallowRef<PathEditorHandle | null>(null)
const loading = ref(true)
const saving = ref(false)
const error = ref<string | null>(null)
const draft = computed(() => editorRef.value?.draft ?? null)
const dirty = computed<boolean>(() => {
  const handle = editorRef.value
  if (!handle) {
    return false
  }
  return handle.dirty.value
})

async function hydrate() {
  error.value = null
  loading.value = true
  if (authStore.isRestoring) {
    await authStore.restoreSession()
  }
  if (!authStore.profileId) {
    loading.value = false
    error.value = 'Missing teacher profile. Please sign in again.'
    return
  }
  let path: EditorLearningPath | null = null
  try {
    path = await fetchPathById(pathId)
  } catch (fetchError) {
    console.error('Unable to fetch path', fetchError)
  }
  if (!path) {
    error.value = 'Learning path not found.'
    loading.value = false
    return
  }
  editorRef.value = usePathEditor(path)
  loading.value = false
}

onMounted(async () => {
  await hydrate()
})

async function handleSave() {
  if (!authStore.canEditPaths) {
    window.alert('You do not have permission to modify this learning path.')
    return
  }
  if (!editorRef.value || !draft.value) return
  if (import.meta.env.DEV) {
    console.warn('[path-editor] save attempt', {
      pathId,
      draft: draft.value
    })
  }
  const invalidBlock = draft.value.steps
    .flatMap((step) => step.blocks.map((block) => ({ step, block })))
    .find(({ block }) => {
      if (block.blockType === 'text') {
        return !block.text || block.text.trim().length === 0
      }
      if (block.blockType === 'image') {
        return !block.image || block.image.trim().length === 0
      }
      return false
    })

  if (invalidBlock) {
    error.value =
      invalidBlock.block.blockType === 'text'
        ? 'Text blocks must contain text before saving.'
        : 'Image blocks require an image URL before saving.'
    return
  }
  saving.value = true
  try {
    await updatePathService(draft.value)
    const refreshed = await fetchPathById(pathId)
    if (import.meta.env.DEV) {
      console.warn('[path-editor] refreshed path', {
        pathId,
        refreshed
      })
    }
    editorRef.value.reset(refreshed)
    error.value = null
  } catch (saveError) {
    const status = (saveError as { status?: number }).status
    const payload = (saveError as { payload?: unknown }).payload
    console.error('Failed to save learning path', saveError, payload)
    if (payload && typeof payload === 'object') {
      error.value = JSON.stringify(payload)
    } else if (status === 400) {
      error.value = 'Server rejected the update. Please check required fields.'
    } else {
      error.value = 'Unable to save changes right now.'
    }
  } finally {
    saving.value = false
  }
}

function handleBack() {
  router.push({ name: 'dashboard' })
}

function markDirty() {
  if (!authStore.canEditPaths) return
  editorRef.value?.markDirty()
}

function addStep() {
  if (!authStore.canEditPaths) return
  editorRef.value?.addStep()
}
</script>

<template>
  <AuthenticatedLayout>
    <div v-if="!loading && draft" class="space-y-6">
      <header class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div class="flex items-center gap-3">
          <button type="button" class="btn btn-ghost btn-sm" @click="handleBack">
            <ArrowLeft class="size-4" />
            Back
          </button>
          <div>
            <h1 class="text-3xl font-semibold">{{ draft.title || 'Untitled path' }}</h1>
            <p class="text-base-content/70 text-sm">
              {{ dirty ? 'Unsaved changes' : 'All changes are saved.' }}
            </p>
            <p v-if="!authStore.canEditPaths" class="text-xs text-warning mt-1">
              You have read-only access. Ask an admin for editing permissions.
            </p>
          </div>
        </div>
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="btn btn-primary"
            :disabled="!authStore.canEditPaths || !dirty || saving"
            @click="handleSave"
          >
            <Loader2 v-if="saving" class="size-4 animate-spin" />
            <Save v-else class="size-4" />
            Save
          </button>
        </div>
      </header>

      <section class="card bg-base-100 shadow-sm">
        <div class="card-body space-y-4">
          <div class="grid gap-4 md:grid-cols-2">
            <div class="space-y-2">
              <label class="label label-text text-sm">Title</label>
              <input
                v-model="draft.title"
                type="text"
                class="input input-bordered w-full"
                :disabled="!authStore.canEditPaths"
                placeholder="Name this learning path"
                @input="markDirty"
              />
            </div>
            <div class="space-y-2">
              <label class="label label-text text-sm">Visibility</label>
              <div class="flex items-center gap-3">
                <input
                  v-model="draft.isPublic"
                  type="checkbox"
                  class="toggle toggle-primary"
                  :disabled="!authStore.canEditPaths"
                  @change="markDirty"
                />
                <span class="text-sm text-base-content/70">
                  {{ draft.isPublic ? 'Public path' : 'Private path' }}
                </span>
              </div>
            </div>
          </div>
          <div class="space-y-2">
            <label class="label label-text text-sm">Description</label>
            <textarea
              v-model="draft.description"
              class="textarea textarea-bordered w-full"
              :disabled="!authStore.canEditPaths"
              rows="4"
              placeholder="Summarise what teachers or learners should expect."
              @input="markDirty"
            />
          </div>
        </div>
      </section>

      <div v-if="error" class="alert alert-error">
        {{ error }}
      </div>

      <section class="space-y-4">
        <header class="flex items-center justify-between">
          <h2 class="text-2xl font-semibold">Steps</h2>
          <button
            type="button"
            class="btn btn-outline btn-sm"
            :disabled="!authStore.canEditPaths"
            @click="addStep"
          >
            <Plus class="size-4" />
            Add step
          </button>
        </header>
        <div v-if="draft.steps.length === 0" class="card bg-base-100 shadow-sm">
          <div class="card-body items-center text-center space-y-3">
            <p class="font-medium">No steps yet</p>
            <p class="text-sm text-base-content/70">
              Add your first step to start outlining this learning path.
            </p>
            <button
              type="button"
              class="btn btn-primary btn-sm"
              :disabled="!authStore.canEditPaths"
              @click="addStep"
            >
              <Plus class="size-4" />
              Add step
            </button>
          </div>
        </div>
        <div v-else class="space-y-4">
          <StepEditorCard
            v-for="(step, index) in draft.steps"
            :key="step.id"
            :step="step"
            :index="index"
            :total-steps="draft.steps.length"
            :disabled="!authStore.canEditPaths"
            @dirty="markDirty"
            @move="(direction) => editorRef?.moveStep(step.id, direction)"
            @remove="editorRef?.removeStep(step.id)"
            @toggle="editorRef?.toggleStep(step.id)"
            @add-block="(type) => editorRef?.addBlock(step.id, type)"
            @remove-block="(blockId) => editorRef?.removeBlock(step.id, blockId)"
            @move-block="({ blockId, direction }) => editorRef?.moveBlock(step.id, blockId, direction)"
            @change-block-type="({ blockId, type }) => editorRef?.changeBlockType(step.id, blockId, type)"
          />
        </div>
      </section>
    </div>

    <div v-else-if="loading" class="flex justify-center py-20">
      <Loader2 class="size-8 animate-spin text-base-content/60" />
    </div>

    <div v-else class="card bg-base-100 shadow">
      <div class="card-body text-center space-y-3">
        <p class="text-lg font-medium">Unable to load this learning path.</p>
        <p class="text-base-content/70">{{ error }}</p>
        <button type="button" class="btn btn-primary" @click="handleBack">
          Back to dashboard
        </button>
      </div>
    </div>
  </AuthenticatedLayout>
</template>
