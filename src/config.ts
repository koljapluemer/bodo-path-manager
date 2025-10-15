const rawApiBase = import.meta.env.VITE_API_BASE_URL

if (!rawApiBase) {
  throw new Error(
    'Missing VITE_API_BASE_URL. Set it in your environment (e.g. http://localhost:8000/api).' 
  )
}

export const API_BASE_URL = rawApiBase.replace(/\/$/, '')

export const AUTH_STORAGE_KEY = 'bodo-auth-tokens'
export const USER_PROFILE_KEY = 'bodo-user-profile'
