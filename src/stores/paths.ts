import { defineStore } from 'pinia'
import {
  fetchPaths,
  fetchPathById,
  createPath as createPathService,
  updatePath as updatePathService,
  deletePath as deletePathService
} from '../services/learning-path-service'
import type { EditorLearningPath } from '../types'
import { useAuthStore } from './auth'

interface PathState {
  items: EditorLearningPath[]
  loading: boolean
  syncing: boolean
  error: string | null
}

function replacePath(items: EditorLearningPath[], next: EditorLearningPath) {
  const index = items.findIndex((item) => item.id === next.id)
  if (index === -1) {
    return [next, ...items]
  }
  const copy = [...items]
  copy.splice(index, 1, next)
  return copy
}

function filterByOwnership(
  paths: EditorLearningPath[],
  profileId: number | null,
  canManageAll: boolean
) {
  if (canManageAll) {
    return paths
  }
  if (profileId == null) {
    return []
  }
  return paths.filter((path) => path.ownerId === profileId)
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
      if (!auth.isAuthenticated) {
        this.items = []
        return
      }
      this.loading = true
      try {
        const fetched = await fetchPaths()
        this.items = filterByOwnership(fetched, auth.profileId, auth.canManageAllPaths)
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
      if (!auth.canCreatePaths) {
        throw new Error('You do not have permission to create learning paths.')
      }
      try {
        const created = await createPathService()
        if (!auth.canManageAllPaths && created.ownerId !== auth.profileId) {
          throw new Error('Backend did not assign ownership to the current user.')
        }
        this.items = [created, ...this.items]
        return created.id
      } catch (error) {
        console.error('Unable to create path', error)
        throw error
      }
    },
    async save(path: EditorLearningPath) {
      const auth = useAuthStore()
      if (!auth.canEditPaths) {
        throw new Error('You do not have permission to update learning paths.')
      }
      if (!auth.canManageAllPaths && path.ownerId !== auth.profileId) {
        throw new Error('You can only edit your own learning paths.')
      }
      try {
        const updated = await updatePathService(path)
        this.items = replacePath(this.items, updated)
      } catch (error) {
        console.error('Failed to save path', error)
        throw error
      }
    },
    async remove(pathId: string) {
      const auth = useAuthStore()
      if (!auth.canEditPaths) {
        throw new Error('You do not have permission to delete learning paths.')
      }
      const current = this.items.find((item) => item.id === pathId)
      if (!current?.remoteId) {
        return
      }
      if (!auth.canManageAllPaths && current.ownerId !== auth.profileId) {
        throw new Error('You can only delete your own learning paths.')
      }
      await deletePathService(current.remoteId)
      this.items = this.items.filter((item) => item.id !== pathId)
    },
    async sync() {
      this.syncing = true
      try {
        await this.load()
      } finally {
        this.syncing = false
      }
    },
    async fetchById(id: string) {
      try {
        const remote = await fetchPathById(id)
        const auth = useAuthStore()
        if (!auth.canManageAllPaths && remote.ownerId !== auth.profileId) {
          throw new Error('You do not have access to this learning path.')
        }
        this.items = replacePath(this.items, remote)
        return remote
      } catch (error) {
        console.error('Unable to fetch path', error)
        throw error
      }
    }
  }
})
