import { API_BASE_URL, AUTH_STORAGE_KEY } from '../config'
import { AuthTokens } from '../types'
import { loadFromStorage, removeFromStorage, saveToStorage } from '../utils/storage'

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

interface ApiRequestOptions extends RequestInit {
  path: string
  method?: HttpMethod
  body?: unknown
  skipAuth?: boolean
}

type TokensListener = (tokens: AuthTokens | null) => void

let tokens: AuthTokens | null = loadFromStorage<AuthTokens>(AUTH_STORAGE_KEY)
let refreshPromise: Promise<AuthTokens | null> | null = null
const tokenListeners = new Set<TokensListener>()

export function onTokensChange(listener: TokensListener) {
  tokenListeners.add(listener)
  return () => tokenListeners.delete(listener)
}

function notifyTokenListeners() {
  tokenListeners.forEach((listener) => listener(tokens))
}

export function getTokens() {
  return tokens
}

export function setTokens(next: AuthTokens | null) {
  tokens = next
  if (next) {
    saveToStorage(AUTH_STORAGE_KEY, next)
  } else {
    removeFromStorage(AUTH_STORAGE_KEY)
  }
  notifyTokenListeners()
}

async function refreshAccessToken() {
  if (!tokens?.refresh) {
    setTokens(null)
    return null
  }
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE_URL}/auth/token/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh: tokens.refresh })
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error('Unable to refresh token')
        }
        const payload = (await response.json()) as Pick<AuthTokens, 'access'>
        const merged: AuthTokens = {
          refresh: tokens?.refresh ?? '',
          access: payload.access
        }
        setTokens(merged)
        return merged
      })
      .catch((error) => {
        console.error(error)
        setTokens(null)
        return null
      })
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}

async function parseResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get('content-type') ?? ''
  if (contentType.includes('application/json')) {
    return (await response.json()) as T
  }
  return (await response.text()) as unknown as T
}

export async function apiRequest<T>(options: ApiRequestOptions) {
  const { path, method = 'GET', body, headers, skipAuth, ...rest } = options
  const fetchHeaders = new Headers(headers)
  if (body !== undefined && body !== null && !(body instanceof FormData)) {
    fetchHeaders.set('Content-Type', 'application/json')
  }
  if (!skipAuth && tokens?.access) {
    fetchHeaders.set('Authorization', `Bearer ${tokens.access}`)
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    body:
      body instanceof FormData
        ? body
        : body !== undefined && body !== null
          ? JSON.stringify(body)
          : undefined,
    headers: fetchHeaders,
    ...rest
  })

  if (response.status === 401 && !skipAuth) {
    await refreshAccessToken()
    if (tokens?.access) {
      fetchHeaders.set('Authorization', `Bearer ${tokens.access}`)
      const retry = await fetch(`${API_BASE_URL}${path}`, {
        method,
        body:
          body instanceof FormData
            ? body
            : body !== undefined && body !== null
              ? JSON.stringify(body)
              : undefined,
        headers: fetchHeaders,
        ...rest
      })
      if (!retry.ok) {
        throw await buildError(retry)
      }
      return parseResponse<T>(retry)
    }
  }

  if (!response.ok) {
    throw await buildError(response)
  }

  return parseResponse<T>(response)
}

async function buildError(response: Response) {
  const payload = await parseResponse<unknown>(response).catch(() => null)
  const error = new Error(
    response.statusText || `Request failed with status ${response.status}`
  )
  Object.assign(error, {
    status: response.status,
    payload
  })
  return error
}
