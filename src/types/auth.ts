export interface AuthTokens {
  access: string
  refresh: string
}

export interface AuthCredentials {
  username: string
  password: string
}

export interface UserProfile {
  id: number
  username: string
  email: string
  display_name?: string
}
