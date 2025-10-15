import { defineStore } from 'pinia'
import type { AuthCredentials, AuthTokens, AuthUser } from '../types'
import {
  obtainToken,
  refreshToken,
  normalizeAuthUser,
  createPlaceholderUser
} from '../services/auth-service'
import { loadFromStorage, removeFromStorage, saveToStorage } from '../utils/storage'
import { USER_PROFILE_KEY } from '../config'
import { getTokens, setTokens as applyTokens } from '../services/api-client'

interface AuthState {
  user: AuthUser | null
  tokens: AuthTokens
  isRestoring: boolean
  isProcessing: boolean
  error: string | null
}

const emptyTokens: AuthTokens = {
  access: null,
  refresh: null
}

let restorePromise: Promise<void> | null = null

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    user: null,
    tokens: { ...emptyTokens },
    isRestoring: true,
    isProcessing: false,
    error: null
  }),
  getters: {
    isAuthenticated(state) {
      return Boolean(state.tokens.access)
    },
    displayName(state) {
      return state.user?.display_name ?? state.user?.username ?? 'Teacher'
    },
    canManageAllPaths(state) {
      return Boolean(state.user?.can_manage_all_learning_paths)
    },
    canCreatePaths(state) {
      return Boolean(
        state.user?.can_manage_all_learning_paths || state.user?.can_create_learning_paths
      )
    },
    canEditPaths(): boolean {
      return this.canCreatePaths || this.canManageAllPaths
    },
    profileId(state) {
      return state.user?.profile_id ?? null
    }
  },
  actions: {
    async restoreSession() {
      if (restorePromise) {
        return restorePromise
      }
      this.isRestoring = true
      restorePromise = Promise.resolve().then(() => {
        const storedTokens = getTokens()
        this.tokens = storedTokens ?? { ...emptyTokens }
        this.user = loadFromStorage<AuthUser>(USER_PROFILE_KEY)
        this.error = null
        this.isRestoring = false
        restorePromise = null
      })
      return restorePromise
    },
    async login(payload: AuthCredentials) {
      if (this.isProcessing) {
        return
      }
      this.isProcessing = true
      this.error = null
      try {
        const response = await obtainToken({
          username: payload.username.trim(),
          password: payload.password
        })

        const tokens: AuthTokens = {
          access: response.access ?? null,
          refresh: response.refresh ?? null
        }
        this.tokens = tokens
        applyTokens(tokens)

        const fallback = this.user ?? createPlaceholderUser(payload.username.trim())
        const user = normalizeAuthUser(response, fallback)
        this.user = user
        saveToStorage(USER_PROFILE_KEY, user)
      } catch (error) {
        console.error('Login failed', error)
        this.tokens = { ...emptyTokens }
        this.user = null
        applyTokens(null)
        removeFromStorage(USER_PROFILE_KEY)
        this.error =
          error instanceof Error ? error.message : 'Unable to sign in right now.'
        throw error
      } finally {
        this.isProcessing = false
      }
    },
    async logout() {
      applyTokens(null)
      removeFromStorage(USER_PROFILE_KEY)
      this.tokens = { ...emptyTokens }
      this.user = null
      this.error = null
    },
    async refreshAccessToken() {
      if (!this.tokens.refresh) {
        throw new Error('Missing refresh token')
      }
      const updated = await refreshToken(this.tokens.refresh)
      this.tokens = {
        ...this.tokens,
        access: updated.access ?? null
      }
      applyTokens(this.tokens)
      return this.tokens.access
    },
    resetError() {
      this.error = null
    }
  }
})
