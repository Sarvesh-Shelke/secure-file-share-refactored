/**
 * Client-side cryptography via Web Crypto API.
 * - PBKDF2 (310k iterations, SHA-256) for password → master key
 * - AES-256-GCM for file encryption and key wrapping
 * - RSA-OAEP (2048-bit) key pairs for secure file sharing
 *
 * Master keys and private keys never leave memory / IndexedDB
 * (private keys are stored encrypted under the master key).
 */

const textEncoder = new TextEncoder();

export function randomBytes(length: number): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(length));
}

export function generateId(): string {
  return Array.from(randomBytes(16))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function buffersEqual(a: ArrayBuffer, b: ArrayBuffer): boolean {
  if (a.byteLength !== b.byteLength) return false;
  const va = new Uint8Array(a);
  const vb = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < va.length; i++) diff |= va[i] ^ vb[i];
  return diff === 0;
}

/* ── Password-based key derivation ─────────────────────── */

export async function deriveMasterKey(
  password: string,
  salt: ArrayBuffer
): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey(
    "raw",
    textEncoder.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 310_000, hash: "SHA-256" },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function hashPassword(
  password: string,
  salt: ArrayBuffer
): Promise<ArrayBuffer> {
  const key = await crypto.subtle.importKey(
    "raw",
    textEncoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  return crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: 310_000, hash: "SHA-256" },
    key,
    256
  );
}

/* ── AES-GCM file encryption ───────────────────────────── */

export async function generateFileKey(): Promise<CryptoKey> {
  return crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );
}

export async function exportRawKey(key: CryptoKey): Promise<ArrayBuffer> {
  return crypto.subtle.exportKey("raw", key);
}

export async function importRawKey(raw: ArrayBuffer): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    raw,
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );
}

export async function encryptData(
  key: CryptoKey,
  data: ArrayBuffer,
  aad: string
): Promise<{ iv: ArrayBuffer; ciphertext: ArrayBuffer }> {
  const iv = randomBytes(12);
  const ciphertext = await crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv,
      additionalData: textEncoder.encode(aad),
      tagLength: 128,
    },
    key,
    data
  );
  return { iv: iv.buffer as ArrayBuffer, ciphertext };
}

export async function decryptData(
  key: CryptoKey,
  iv: ArrayBuffer,
  ciphertext: ArrayBuffer,
  aad: string
): Promise<ArrayBuffer> {
  return crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv,
      additionalData: textEncoder.encode(aad),
      tagLength: 128,
    },
    key,
    ciphertext
  );
}

/** AES-GCM wrap: prepends 12-byte IV to ciphertext. */
export async function aesWrap(
  wrappingKey: CryptoKey,
  rawKey: ArrayBuffer,
  aad: string
): Promise<ArrayBuffer> {
  const iv = randomBytes(12);
  const ct = await crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv,
      additionalData: textEncoder.encode(aad),
      tagLength: 128,
    },
    wrappingKey,
    rawKey
  );
  const out = new Uint8Array(12 + ct.byteLength);
  out.set(iv, 0);
  out.set(new Uint8Array(ct), 12);
  return out.buffer;
}

export async function aesUnwrap(
  wrappingKey: CryptoKey,
  payload: ArrayBuffer,
  aad: string
): Promise<ArrayBuffer> {
  const bytes = new Uint8Array(payload);
  const iv = bytes.slice(0, 12);
  const ct = bytes.slice(12);
  return crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv,
      additionalData: textEncoder.encode(aad),
      tagLength: 128,
    },
    wrappingKey,
    ct
  );
}

/* ── RSA-OAEP key pairs for sharing ────────────────────── */

export async function generateKeyPair(): Promise<CryptoKeyPair> {
  return crypto.subtle.generateKey(
    {
      name: "RSA-OAEP",
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256",
    },
    true,
    ["encrypt", "decrypt"]
  );
}

export async function exportPublicKey(key: CryptoKey): Promise<ArrayBuffer> {
  return crypto.subtle.exportKey("spki", key);
}

export async function importPublicKey(spki: ArrayBuffer): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "spki",
    spki,
    { name: "RSA-OAEP", hash: "SHA-256" },
    true,
    ["encrypt"]
  );
}

export async function exportPrivateKey(key: CryptoKey): Promise<ArrayBuffer> {
  return crypto.subtle.exportKey("pkcs8", key);
}

export async function importPrivateKey(pkcs8: ArrayBuffer): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "pkcs8",
    pkcs8,
    { name: "RSA-OAEP", hash: "SHA-256" },
    false,
    ["decrypt"]
  );
}

/** Encrypt raw AES key under a recipient's public key. */
export async function rsaWrap(
  publicKey: CryptoKey,
  rawKey: ArrayBuffer
): Promise<ArrayBuffer> {
  return crypto.subtle.encrypt({ name: "RSA-OAEP" }, publicKey, rawKey);
}

/** Decrypt raw AES key with owner's private key. */
export async function rsaUnwrap(
  privateKey: CryptoKey,
  wrapped: ArrayBuffer
): Promise<ArrayBuffer> {
  return crypto.subtle.decrypt({ name: "RSA-OAEP" }, privateKey, wrapped);
}
