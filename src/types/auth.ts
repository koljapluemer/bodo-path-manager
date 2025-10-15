export interface AuthTokens {
  access: string | null
  refresh: string | null
}

export interface AuthCredentials {
  username: string
  password: string
}

export interface AuthUser {
  id: number
  username: string
  email: string
  display_name: string | null
  profile_id: number | null
  can_create_learning_paths: boolean
  can_manage_all_learning_paths: boolean
}

export interface AuthProfilePayload {
  id: number
  display_name?: string | null
  can_create_learning_paths: boolean
  can_manage_all_learning_paths: boolean
}

export interface AuthResponse extends AuthTokens {
  user?: AuthUser
  profile?: AuthProfilePayload
}

export interface UserProfile {
  id: number
  user_id: number
  username: string
  email: string
  display_name?: string | null
  can_create_learning_paths: boolean
  can_manage_all_learning_paths: boolean
}
