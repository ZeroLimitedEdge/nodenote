// Local storage for unauthorized users
// Using localStorage + encryption for security

const STORAGE_KEY = 'nodenote-local-data'
const ENCRYPTION_KEY = 'nodenote-local-encryption-key'

interface LocalStorageData {
  spaces: Array<{
    id: string
    name: string
    nodes: any[]
    createdAt: number
    updatedAt: number
  }>
  activeSpaceId: string | null
  lastSaved: number
}

// Encrypt data for local storage
async function encryptLocalData(data: LocalStorageData): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(ENCRYPTION_KEY),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  )
  
  const derivedKey = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: new TextEncoder().encode(STORAGE_KEY),
      iterations: 100000,
      hash: 'SHA-256'
    },
    key,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  )
  
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    derivedKey,
    new TextEncoder().encode(JSON.stringify(data))
  )
  
  const encryptedArray = Array.from(new Uint8Array(encrypted))
  const ivArray = Array.from(iv)
  return JSON.stringify({ iv: ivArray, data: encryptedArray })
}

// Decrypt data from local storage
async function decryptLocalData<T>(encryptedString: string): Promise<T> {
  const { iv, data } = JSON.parse(encryptedString)
  
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(ENCRYPTION_KEY),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  )
  
  const derivedKey = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: new TextEncoder().encode(STORAGE_KEY),
      iterations: 100000,
      hash: 'SHA-256'
    },
    key,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  )
  
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: new Uint8Array(iv) },
    derivedKey,
    new Uint8Array(data)
  )
  
  return JSON.parse(new TextDecoder().decode(decrypted))
}

// Save data
export async function saveLocalData(data: LocalStorageData): Promise<void> {
  try {
    const encrypted = await encryptLocalData(data)
    localStorage.setItem(STORAGE_KEY, encrypted)
  } catch (error) {
    console.error('Error saving local data:', error)
  }
}

// Load data
export async function loadLocalData(): Promise<LocalStorageData | null> {
  try {
    const encrypted = localStorage.getItem(STORAGE_KEY)
    if (!encrypted) return null

    return await decryptLocalData<LocalStorageData>(encrypted)
  } catch (error) {
    console.error('Error loading local data:', error)
    return null
  }
}

// Clear local data
export function clearLocalData(): void {
  localStorage.removeItem(STORAGE_KEY)
}

// Check for local data
export function hasLocalData(): boolean {
  return localStorage.getItem(STORAGE_KEY) !== null
}
