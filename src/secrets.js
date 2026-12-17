// Technamooz AI — versioned secret-at-rest encryption for Workers

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const PREFIX = 'v1:';
const SALT = encoder.encode('technamooz-ai-credential-v1');

function requiredSecret(env) {
  const secret = String(env && env.ENCRYPTION_KEY || '').trim();
  if (secret.length < 32) {
    throw new Error('ENCRYPTION_KEY must be configured with at least 32 characters');
  }
  return secret;
}

async function keyFromSecret(secret) {
  const base = await crypto.subtle.importKey('raw', encoder.encode(secret), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: SALT, iterations: 100000 },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export function isEncryptedSecret(value) {
  return typeof value === 'string' && value.startsWith(PREFIX);
}

export async function encryptSecret(env, plaintext) {
  if (plaintext == null || String(plaintext) === '') return null;
  const key = await keyFromSecret(requiredSecret(env));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoder.encode(String(plaintext))
  );
  const combined = new Uint8Array(iv.length + ciphertext.byteLength);
  combined.set(iv);
  combined.set(new Uint8Array(ciphertext), iv.length);
  return PREFIX + btoa(String.fromCharCode(...combined));
}

export async function decryptSecret(env, ciphertext) {
  if (!ciphertext) return null;
  if (!isEncryptedSecret(ciphertext)) return null;
  const encoded = String(ciphertext).slice(PREFIX.length);
  let combined;
  try {
    combined = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
  if (combined.length <= 12) return null;
  try {
    const key = await keyFromSecret(requiredSecret(env));
    const plaintext = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: combined.slice(0, 12) },
      key,
      combined.slice(12)
    );
    return decoder.decode(plaintext);
  } catch {
    return null;
  }
}

export function encryptionConfigured(env) {
  try {
    requiredSecret(env);
    return true;
  } catch {
    return false;
  }
}
