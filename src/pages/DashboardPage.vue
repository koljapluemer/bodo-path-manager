<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2
} from 'lucide-vue-next'
import AuthenticatedLayout from '../layouts/AuthenticatedLayout.vue'
import { useAuthStore } from '../stores'
import {
  createPath as createPathService,
  deletePath as deletePathService,
  fetchPaths
} from '../services/learning-path-service'
import type { EditorLearningPath } from '../types'

const router = useRouter()
const authStore = useAuthStore()

const items = ref<EditorLearningPath[]>([])
const loading = ref(false)
const syncing = ref(false)
const error = ref<string | null>(null)

const paths = computed(() =>
  [...items.value].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
)
const canCreate = computed(() => authStore.canCreatePaths)
const canEdit = computed(() => authStore.canEditPaths)

const formatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short'
})

let bootstrapped = false

function filterByOwnership(all: EditorLearningPath[]) {
  if (authStore.canManageAllPaths) {
    return all
  }
  const profileId = authStore.profileId
  if (profileId == null) {
    return []
  }
  return all.filter((path) => path.ownerId === profileId)
}

async function loadPaths() {
  if (!authStore.isAuthenticated) {
    items.value = []
    return
  }
  loading.value = true
  try {
    const remote = await fetchPaths()
    items.value = filterByOwnership(remote)
    error.value = null
  } catch (fetchError) {
    console.error('Failed to load paths', fetchError)
    error.value = 'Unable to load paths right now.'
  } finally {
    loading.value = false
  }
}

watch(
  () => authStore.profileId,
  async (value) => {
    if (!value) {
      return
    }
    if (!bootstrapped) {
      bootstrapped = true
      await loadPaths()
      return
    }
    await loadPaths()
  },
  { immediate: true }
)

async function handleCreate() {
  if (!canCreate.value) {
    window.alert('You do not have permission to create learning paths.')
    return
  }
  try {
    const created = await createPathService()
    if (!authStore.canManageAllPaths && created.ownerId !== authStore.profileId) {
      throw new Error('Backend did not assign ownership to the current user.')
    }
    items.value = [created, ...items.value]
    router.push({ name: 'path-editor', params: { id: created.id } })
  } catch (error) {
    console.error('Unable to create path', error)
    window.alert('Unable to create a learning path right now.')
  }
}

function handleOpen(id: string) {
  router.push({ name: 'path-editor', params: { id } })
}

async function handleDelete(id: string) {
  const confirmed = window.confirm('Delete this learning path?')
  if (!confirmed) return
  try {
    const current = items.value.find((path) => path.id === id)
    if (!current?.remoteId) {
      return
    }
    await deletePathService(current.remoteId)
    items.value = items.value.filter((path) => path.id !== id)
  } catch (error) {
    console.error('Unable to delete path', error)
    window.alert('Unable to delete this path right now.')
  }
}

async function handleSync() {
  syncing.value = true
  try {
    await loadPaths()
  } finally {
    syncing.value = false
  }
}
</script>

<template>
  <AuthenticatedLayout>
    <section class="space-y-6">
      <header class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 class="text-3xl font-semibold">Learning Paths</h2>
          <p class="text-base-content/70">
            Build, edit, and keep your learning paths in sync with the backend.
          </p>
        </div>
        <div class="flex flex-wrap gap-3">
          <button
            type="button"
            class="btn btn-outline"
            :disabled="syncing"
            @click="handleSync"
          >
            <Loader2 v-if="syncing" class="size-4 animate-spin" />
            <RefreshCw v-else class="size-4" />
            <span>{{ syncing ? 'Syncing...' : 'Sync' }}</span>
          </button>
          <button
            type="button"
            class="btn btn-primary"
            :disabled="!canCreate"
            @click="handleCreate"
          >
            <Plus class="size-5" />
            <span>New Path</span>
          </button>
        </div>
        <p v-if="!canCreate" class="text-sm text-base-content/60">
          You have read-only access. Ask an admin to enable path creation.
        </p>
      </header>

      <div v-if="error" class="alert alert-error">
        {{ error }}
      </div>

      <div v-if="loading" class="grid gap-4 md:grid-cols-2">
        <div v-for="n in 4" :key="n" class="card bg-base-100 shadow">
          <div class="card-body space-y-3">
            <div class="skeleton h-6 w-2/3"></div>
            <div class="skeleton h-4 w-5/6"></div>
            <div class="skeleton h-4 w-1/2"></div>
            <div class="skeleton h-10 w-full"></div>
          </div>
        </div>
      </div>

      <div v-else-if="paths.length === 0" class="card bg-base-100 shadow">
        <div class="card-body items-center text-center space-y-3">
          <p class="text-lg font-medium">No learning paths yet</p>
          <p class="text-base-content/70">
            Start by creating a new learning path. You can always edit or expand it later.
          </p>
          <button
            type="button"
            class="btn btn-primary"
            :disabled="!canCreate"
            @click="handleCreate"
          >
            <Plus class="size-5" />
            Create your first path
          </button>
        </div>
      </div>

      <div v-else class="grid gap-4 md:grid-cols-2">
        <article
          v-for="path in paths"
          :key="path.id"
          class="card bg-base-100 shadow"
        >
          <div class="card-body space-y-4">
            <div class="flex items-start justify-between gap-4">
              <div class="space-y-1">
                <h3 class="text-xl font-semibold">{{ path.title }}</h3>
                <p class="text-sm text-base-content/70 line-clamp-3">
                  {{ path.description || 'No description yet. Click edit to add one.' }}
                </p>
              </div>
              <span class="badge badge-outline badge-sm">Synced</span>
            </div>

            <div class="flex items-center justify-between text-xs text-base-content/60">
              <span>{{ path.steps.length }} steps</span>
              <span>Updated {{ formatter.format(new Date(path.updatedAt)) }}</span>
            </div>

            <div class="flex gap-2">
              <button type="button" class="btn btn-primary btn-sm flex-1" @click="handleOpen(path.id)">
                <Pencil class="size-4" />
                Edit
              </button>
              <button
                type="button"
                class="btn btn-ghost btn-sm text-error"
                :disabled="!canEdit"
                @click="handleDelete(path.id)"
              >
                <Trash2 class="size-4" />
              </button>
            </div>
          </div>
        </article>
      </div>
    </section>
  </AuthenticatedLayout>
</template>
