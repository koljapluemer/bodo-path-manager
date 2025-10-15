import { USER_PROFILE_KEY } from '../config'
import { AuthCredentials, AuthTokens, UserProfile } from '../types'
import { loadFromStorage, removeFromStorage, saveToStorage } from '../utils/storage'
import { apiRequest, getTokens, setTokens } from './api-client'

type ProfileListener = (profile: UserProfile | null) => void

let profile = loadFromStorage<UserProfile>(USER_PROFILE_KEY)
const profileListeners = new Set<ProfileListener>()

export function onProfileChange(listener: ProfileListener) {
  profileListeners.add(listener)
  return () => profileListeners.delete(listener)
}

function notifyProfileListeners() {
  profileListeners.forEach((listener) => listener(profile))
}

export function getProfile() {
  return profile
}

function setProfile(next: UserProfile | null) {
  profile = next
  if (next) {
    saveToStorage(USER_PROFILE_KEY, next)
  } else {
    removeFromStorage(USER_PROFILE_KEY)
  }
  notifyProfileListeners()
}

export async function login(credentials: AuthCredentials) {
  const tokens = await apiRequest<AuthTokens>({
    path: '/auth/token/',
    method: 'POST',
    body: credentials,
    skipAuth: true
  })
  setTokens(tokens)
  await loadProfile()
  return tokens
}

export function logout() {
  setTokens(null)
  setProfile(null)
}

export async function loadProfile() {
  if (!getTokens()) {
    setProfile(null)
    return null
  }
  const candidates = ['/auth/me/', '/auth/profile/', '/users/me/']
  for (const path of candidates) {
    try {
      const data = await apiRequest<UserProfile>({ path })
      setProfile(data)
      return data
    } catch (error) {
      console.warn(`Profile endpoint ${path} unavailable`, error)
    }
  }

  const fallback = profile ?? null
  if (!fallback) {
    setProfile(null)
  }
  return fallback
}
