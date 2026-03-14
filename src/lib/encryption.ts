// Data encryption utilities
// Using Web Crypto API for client-side encryption

// Encryption salt from environment variable (required)
const ENCRYPTION_SALT = import.meta.env.VITE_ENCRYPTION_SALT || 'nodenote-default-salt-v1'

if (!import.meta.env.VITE_ENCRYPTION_SALT) {
  console.warn('Warning: VITE_ENCRYPTION_SALT is not set. Using default salt.')
}

// Generate encryption key from password
export async function generateEncryptionKey(password: string): Promise<CryptoKey> {
  const encoder = new TextEncoder()
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  )
  
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: encoder.encode(ENCRYPTION_SALT),
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  )
}

// Encrypt data
export async function encryptData(data: any, key: CryptoKey | string): Promise<string> {
  // If key is string, derive encryption key from it
  const encryptionKey = typeof key === 'string' 
    ? await generateEncryptionKey(key)
    : key
  
  const encoder = new TextEncoder()
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    encryptionKey,
    encoder.encode(JSON.stringify(data))
  )

  // Save IV with encrypted data
  const encryptedArray = Array.from(new Uint8Array(encrypted))
  const ivArray = Array.from(iv)
  return JSON.stringify({ iv: ivArray, data: encryptedArray })
}

// Decrypt data
export async function decryptData<T>(encryptedString: string, key: CryptoKey): Promise<T> {
  const { iv, data } = JSON.parse(encryptedString)
  const decoder = new TextDecoder()
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: new Uint8Array(iv) },
    key,
    new Uint8Array(data)
  )
  
  return JSON.parse(decoder.decode(decrypted))
}

// Encrypt space
export async function encryptSpace(spaceData: any, encryptionKey: string): Promise<string> {
  const key = await generateEncryptionKey(encryptionKey)
  return encryptData(spaceData, key)
}

// Decrypt space
export async function decryptSpace<T>(encryptedSpace: string, encryptionKey: string): Promise<T> {
  const key = await generateEncryptionKey(encryptionKey)
  return decryptData<T>(encryptedSpace, key)
}

// Hash password for storage
export async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder()
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoder.encode(password))
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
}
