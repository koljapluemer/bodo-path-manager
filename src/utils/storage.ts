export function loadFromStorage<T>(key: string): T | null {
  try {
    const value = localStorage.getItem(key)
    if (!value) {
      return null
    }
    return JSON.parse(value) as T
  } catch (error) {
    console.warn(`Failed to load ${key} from storage`, error)
    return null
  }
}

export function saveToStorage<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value))
}

export function removeFromStorage(key: string) {
  localStorage.removeItem(key)
}
