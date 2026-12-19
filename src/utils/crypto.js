// Browser-native Web Crypto API hashing utilities (SHA-256 + random per-record salt)
// Prevents storing plaintext passwords, PINs, or access codes in client storage or source files.

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function sha256Hex(text) {
  const value = String(text || '');
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(value);
    const digest = await window.crypto.subtle.digest('SHA-256', encoded);
    return toHex(digest);
  }
  // Minimal deterministic fallback if subtle crypto is unavailable in non-secure context
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function generateSaltHex(byteLength = 16) {
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const bytes = new Uint8Array(byteLength);
    window.crypto.getRandomValues(bytes);
    return toHex(bytes);
  }
  return Math.random().toString(36).slice(2, 18);
}

export async function createSaltedPasswordHash(password) {
  const salt = generateSaltHex(16);
  const digest = await sha256Hex(`${salt}:${password}`);
  return `${salt}$${digest}`;
}

export async function verifySaltedPasswordHash(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  if (storedHash.includes('$')) {
    const [salt, expectedDigest] = storedHash.split('$');
    const actualDigest = await sha256Hex(`${salt}:${password}`);
    return actualDigest === expectedDigest;
  }
  const plainDigest = await sha256Hex(password);
  return plainDigest === storedHash;
}
