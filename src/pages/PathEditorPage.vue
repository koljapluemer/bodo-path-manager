<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowLeft,
  Loader2,
  Plus,
  RefreshCw,
  Save
} from 'lucide-vue-next'
import AuthenticatedLayout from '../layouts/AuthenticatedLayout.vue'
import StepEditorCard from '../components/path/StepEditorCard.vue'
import { usePathsStore } from '../stores'
import { usePathEditor } from '../composables/usePathEditor'

const route = useRoute()
const router = useRouter()
const pathId = route.params.id as string

const pathsStore = usePathsStore()

const editorRef = ref<ReturnType<typeof usePathEditor> | null>(null)
const loading = ref(true)
const saving = ref(false)
const error = ref<string | null>(null)

const syncing = computed(() => pathsStore.syncing)
const draft = computed(() => editorRef.value?.draft ?? null)
const dirty = computed(() => editorRef.value?.dirty.value ?? false)

async function hydrate() {
  loading.value = true
  await pathsStore.load()
  let path = pathsStore.findById(pathId)
  if (!path) {
    await pathsStore.sync()
    path = pathsStore.findById(pathId)
  }
  if (!path) {
    error.value = 'Learning path not found.'
    loading.value = false
    return
  }
  editorRef.value = usePathEditor(path)
  loading.value = false
}

onMounted(() => {
  hydrate()
})

async function handleSave() {
  if (!editorRef.value || !draft.value) return
  saving.value = true
  try {
    await pathsStore.save(draft.value)
    const updated = pathsStore.findById(pathId)
    if (updated) {
      editorRef.value.reset(updated)
    }
  } finally {
    saving.value = false
  }
}

async function handleSync() {
  await pathsStore.sync()
  const updated = pathsStore.findById(pathId)
  if (updated && editorRef.value) {
    editorRef.value.reset(updated)
  }
}

function handleBack() {
  router.push({ name: 'dashboard' })
}

function markDirty() {
  editorRef.value?.markDirty()
}

function addStep() {
  editorRef.value?.addStep()
}
</script>

<template>
  <AuthenticatedLayout>
    <div class="space-y-6" v-if="!loading && draft">
      <header class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div class="flex items-center gap-3">
          <button type="button" class="btn btn-ghost btn-sm" @click="handleBack">
            <ArrowLeft class="size-4" />
            Back
          </button>
          <div>
            <h1 class="text-3xl font-semibold">{{ draft.title || 'Untitled path' }}</h1>
            <p class="text-base-content/70 text-sm">
              {{ draft.pendingSync ? 'Local changes, remember to sync.' : 'All changes synced.' }}
            </p>
          </div>
        </div>
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="btn btn-outline"
            :disabled="syncing"
            @click="handleSync"
          >
            <Loader2 v-if="syncing" class="size-4 animate-spin" />
            <RefreshCw v-else class="size-4" />
            Sync
          </button>
          <button
            type="button"
            class="btn btn-primary"
            :disabled="!dirty || saving"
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
              rows="4"
              placeholder="Summarise what teachers or learners should expect."
              @input="markDirty"
            />
          </div>
        </div>
      </section>

      <section class="space-y-4">
        <header class="flex items-center justify-between">
          <h2 class="text-2xl font-semibold">Steps</h2>
          <button type="button" class="btn btn-outline btn-sm" @click="addStep">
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
            <button type="button" class="btn btn-primary btn-sm" @click="addStep">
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
