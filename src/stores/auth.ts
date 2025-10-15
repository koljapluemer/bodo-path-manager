import { defineStore } from 'pinia'
import type { AuthCredentials, AuthTokens, UserProfile } from '../types'
import {
  getProfile,
  loadProfile,
  login as serviceLogin,
  logout as serviceLogout,
  onProfileChange
} from '../services/auth-service'
import { getTokens, onTokensChange, setTokens as setTokenService } from '../services/api-client'

interface AuthState {
  tokens: AuthTokens | null
  profile: UserProfile | null
  loading: boolean
  error: string | null
  ready: boolean
}

const unsubscribers: Array<() => void> = []

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    tokens: getTokens(),
    profile: getProfile(),
    loading: false,
    error: null,
    ready: false
  }),
  getters: {
    isAuthenticated(state) {
      return Boolean(state.tokens?.access)
    },
    displayName(state) {
      return state.profile?.display_name ?? state.profile?.username ?? 'Teacher'
    }
  },
  actions: {
    init() {
      if (this.ready) {
        return
      }
      const unsubscribeTokens = onTokensChange((next) => {
        this.tokens = next
        if (next && !this.profile) {
          this.ensureProfile()
        }
        if (!next) {
          this.profile = null
        }
      })
      const unsubscribeProfile = onProfileChange((next) => {
        this.profile = next
      })
      unsubscribers.push(unsubscribeTokens, unsubscribeProfile)
      this.ready = true
      if (this.tokens && !this.profile) {
        this.ensureProfile()
      }
    },
    async login(credentials: AuthCredentials) {
      this.loading = true
      this.error = null
      try {
        await serviceLogin(credentials)
        this.tokens = getTokens()
        this.profile = getProfile()
        if (!this.profile) {
          await this.ensureProfile()
          if (!this.profile) {
            this.profile = {
              id: 0,
              username: credentials.username,
              email: ''
            }
          }
        }
      } catch (error) {
        console.error('Login failed', error)
        this.error =
          error instanceof Error ? error.message : 'Unable to sign in right now.'
        setTokenService(null)
        this.profile = null
        throw error
      } finally {
        this.loading = false
      }
    },
    async ensureProfile() {
      try {
        const profile = await loadProfile()
        if (profile) {
          this.profile = profile
        }
      } catch (error) {
        console.warn('Unable to load profile', error)
      }
    },
    logout() {
      serviceLogout()
      this.tokens = null
      this.profile = null
    },
    resetError() {
      this.error = null
    }
  }
})

export function disposeAuthStore() {
  unsubscribers.forEach((fn) => fn())
  unsubscribers.splice(0, unsubscribers.length)
}
