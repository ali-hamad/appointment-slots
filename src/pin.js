// Provider PIN: a SOFT lock for static hosting. Only a salted PBKDF2 hash is stored in config.json
// (never the PIN). It keeps casual visitors out of the provider page; it cannot stop a determined
// person, because everything runs in the browser. Use the Cloudflare admin mode for real protection.

const ITER = 100000;
const enc = new TextEncoder();
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export const DEFAULT_PIN = '1234'; // shipped default; the provider is nudged to change it
export const isValidPin = (pin) => /^\d{4,8}$/.test(String(pin));
export const hasPin = (rec) => Boolean(rec && typeof rec === 'object' && rec.salt && rec.hash);

async function derive(pin, salt, iterations) {
  const key = await globalThis.crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']);
  return globalThis.crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
}

/** Returns { salt, hash, iter } (all text), safe to store in config.json. */
export async function hashPin(pin) {
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  return { salt: b64(salt), hash: b64(await derive(String(pin), salt, ITER)), iter: ITER };
}

export async function verifyPin(pin, rec) {
  if (!hasPin(rec)) return false;
  try {
    const iter = Math.min(1_000_000, Math.max(1000, Number(rec.iter) || ITER));
    const got = b64(await derive(String(pin), unb64(rec.salt), iter));
    let diff = got.length ^ rec.hash.length;
    for (let i = 0; i < Math.max(got.length, rec.hash.length); i++) diff |= (got.charCodeAt(i) || 0) ^ (rec.hash.charCodeAt(i) || 0);
    return diff === 0;
  } catch {
    return false;
  }
}
