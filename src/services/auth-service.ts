import type { AuthCredentials, AuthResponse, AuthTokens, AuthUser } from '../types'
import { apiRequest } from './api-client'

export async function obtainToken(credentials: AuthCredentials): Promise<AuthResponse> {
  return apiRequest<AuthResponse>({
    path: '/auth/token/',
    method: 'POST',
    body: credentials,
    skipAuth: true
  })
}

export async function refreshToken(refresh: string): Promise<Pick<AuthTokens, 'access'>> {
  return apiRequest<Pick<AuthTokens, 'access'>>({
    path: '/auth/token/refresh/',
    method: 'POST',
    body: { refresh },
    skipAuth: true
  })
}

export function normalizeAuthUser(response: AuthResponse, fallback: AuthUser): AuthUser {
  const baseUser = response.user ?? fallback
  const profile = response.profile ?? null

  return {
    id: baseUser.id,
    username: baseUser.username,
    email: baseUser.email,
    display_name: profile?.display_name ?? fallback.display_name ?? null,
    profile_id: profile?.id ?? fallback.profile_id ?? null,
    can_create_learning_paths:
      profile?.can_create_learning_paths ?? fallback.can_create_learning_paths ?? false,
    can_manage_all_learning_paths:
      profile?.can_manage_all_learning_paths ?? fallback.can_manage_all_learning_paths ?? false
  }
}

export function createPlaceholderUser(username: string): AuthUser {
  return {
    id: -1,
    username,
    email: '',
    display_name: null,
    profile_id: null,
    can_create_learning_paths: false,
    can_manage_all_learning_paths: false
  }
}
