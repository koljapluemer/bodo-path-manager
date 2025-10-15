import { defineStore } from 'pinia'
import {
  createEmptyPath,
  deletePath as deletePathService,
  docToEditor,
  listLocalPaths,
  savePath as savePathService,
  syncPaths
} from '../services/learning-path-service'
import type { EditorLearningPath } from '../types'
import { useAuthStore } from './auth'

interface PathState {
  items: EditorLearningPath[]
  loading: boolean
  syncing: boolean
  error: string | null
}

export const usePathsStore = defineStore('paths', {
  state: (): PathState => ({
    items: [],
    loading: false,
    syncing: false,
    error: null
  }),
  getters: {
    sortedPaths(state) {
      return [...state.items].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    },
    findById: (state) => (id: string) => state.items.find((item) => item.id === id)
  },
  actions: {
    async load() {
      const auth = useAuthStore()
      const ownerId = auth.profile?.id ?? 0
      this.loading = true
      try {
        const docs = await listLocalPaths(ownerId)
        this.items = docs.map(docToEditor)
        this.error = null
      } catch (error) {
        console.error('Failed to load paths', error)
        this.error = 'Unable to load paths right now.'
      } finally {
        this.loading = false
      }
    },
    async createNewPath() {
      const auth = useAuthStore()
      const ownerId = auth.profile?.id ?? 0
      const doc = createEmptyPath(ownerId)
      await savePathService(doc)
      await this.load()
      return doc.id
    },
    async save(path: EditorLearningPath) {
      const auth = useAuthStore()
      const ownerId = auth.profile?.id ?? 0
      await savePathService({
        ...path,
        ownerId,
        pendingSync: true
      })
      await this.load()
    },
    async remove(pathId: string) {
      const current = this.items.find((item) => item.id === pathId)
      if (!current) {
        return
      }
      await deletePathService({
        ...current,
        pendingSync: false
      })
      await this.load()
    },
    async sync() {
      const auth = useAuthStore()
      const ownerId = auth.profile?.id ?? 0
      this.syncing = true
      try {
        await syncPaths(ownerId)
      } finally {
        this.syncing = false
        await this.load()
      }
    }
  }
})
