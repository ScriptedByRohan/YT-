import crypto from 'crypto';
import env from '../config/env.js';

/**
 * AES-256-GCM encryption for sensitive data at rest (YouTube OAuth tokens).
 *
 * The master key is derived from SESSION_SECRET. In production you should set
 * a dedicated, high-entropy ENCRYPTION_KEY (base64, 32 bytes). If absent we
 * derive one deterministically from SESSION_SECRET so local dev still works.
 */

const ALGO = 'aes-256-gcm';
const IV_LEN = 12;

function getKey() {
  const raw = process.env.ENCRYPTION_KEY || env.sessionSecret;
  // Derive a stable 32-byte key regardless of input length.
  return crypto.createHash('sha256').update(raw).digest();
}

export function encrypt(plainText) {
  if (plainText == null) return null;
  const key = getKey();
  const iv = crypto.randomBytes(IV_LEN);
  const cipher = crypto.createCipheriv(ALGO, key, iv);
  const enc = Buffer.concat([
    cipher.update(String(plainText), 'utf8'),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  // layout: iv | tag | ciphertext  (all base64)
  return Buffer.concat([iv, tag, enc]).toString('base64');
}

export function decrypt(payload) {
  if (!payload) return null;
  try {
    const key = getKey();
    const buf = Buffer.from(payload, 'base64');
    const iv = buf.subarray(0, IV_LEN);
    const tag = buf.subarray(IV_LEN, IV_LEN + 16);
    const enc = buf.subarray(IV_LEN + 16);
    const decipher = crypto.createDecipheriv(ALGO, key, iv);
    decipher.setAuthTag(tag);
    const dec = Buffer.concat([decipher.update(enc), decipher.final()]);
    return dec.toString('utf8');
  } catch (err) {
    // Auth tag mismatch / tampered data → treat as unusable.
    return null;
  }
}
