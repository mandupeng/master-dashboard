/**
 * Server-side PIN hashing (scrypt), stateless HMAC device tokens, and brute-force rate limiter.
 * Zero secrets are stored in git or plaintext env vars: salt, scrypt hash, and tokenSecret live in Firestore `_system/auth`.
 */
import crypto from 'node:crypto';
import { DEFAULTS, LIMITS } from '../shared/constants.js';

export function hashPin(pin, saltHex = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(String(pin), saltHex, 64).toString('hex');
  return { salt: saltHex, hash: derived };
}

export function verifyPinHash(pin, salt, expectedHashHex) {
  if (!pin || !salt || !expectedHashHex) return false;
  const candidate = crypto.scryptSync(String(pin), String(salt), 64);
  const expected = Buffer.from(String(expectedHashHex), 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

export function signDeviceToken(tokenSecret, pinVersion) {
  const payload = Buffer.from(
    JSON.stringify({ v: Number(pinVersion) || 1, iat: Date.now() }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', tokenSecret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyDeviceToken(token, tokenSecret, currentPinVersion) {
  if (!token || !tokenSecret || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', tokenSecret).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return Number(parsed.v) === Number(currentPinVersion || 1);
  } catch {
    return false;
  }
}

export function parseCookieHeader(cookieHeader) {
  const out = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    try {
      out[k] = decodeURIComponent(v);
    } catch {
      out[k] = v;
    }
  }
  return out;
}

export function extractRequestToken(req) {
  const authHeader = String(req.headers.authorization || '');
  if (authHeader.startsWith('Bearer ')) {
    const t = authHeader.slice(7).trim();
    if (t) return t;
  }
  const headerToken = String(req.headers['x-dashboard-token'] || '').trim();
  if (headerToken) return headerToken;
  const cookies = parseCookieHeader(req.headers.cookie);
  if (cookies[DEFAULTS.COOKIE_NAME]) return cookies[DEFAULTS.COOKIE_NAME];
  if (typeof req.query?.token === 'string' && req.query.token.trim()) {
    return req.query.token.trim();
  }
  return '';
}

export function createRateLimiter(
  maxAttempts = LIMITS.AUTH_MAX_ATTEMPTS,
  windowMs = LIMITS.AUTH_WINDOW_MS
) {
  const buckets = new Map();
  return {
    check(ip) {
      const now = Date.now();
      const key = String(ip || 'unknown');
      const entries = (buckets.get(key) || []).filter((ts) => now - ts < windowMs);
      buckets.set(key, entries);
      return { allowed: entries.length < maxAttempts, remaining: Math.max(0, maxAttempts - entries.length) };
    },
    recordFailure(ip) {
      const now = Date.now();
      const key = String(ip || 'unknown');
      const entries = (buckets.get(key) || []).filter((ts) => now - ts < windowMs);
      entries.push(now);
      buckets.set(key, entries);
    },
    clear(ip) {
      buckets.delete(String(ip || 'unknown'));
    },
  };
}
