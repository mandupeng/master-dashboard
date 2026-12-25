import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import compression from 'compression';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { API_PATHS, DEFAULTS, LIMITS, SSE_EVENTS } from './shared/constants.js';
import { normalizeDashboardState, parseImportedJson } from './shared/calculations.js';
import { applyDashboardMutation } from './shared/mutations.js';
import { createSampleSeed } from './shared/sampleSeed.js';
import {
  createRateLimiter,
  extractRequestToken,
  hashPin,
  signDeviceToken,
  verifyDeviceToken,
  verifyPinHash,
} from './server/auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.join(__dirname, 'dist');

const projectId = process.env.GOOGLE_CLOUD_PROJECT || process.env.GCP_PROJECT || undefined;
const databaseId = process.env.FIRESTORE_DATABASE_ID || DEFAULTS.FIRESTORE_DATABASE_ID;

const adminApp = getApps()[0] || initializeApp(projectId ? { projectId } : {});
const adminDb = getFirestore(adminApp, databaseId);

const dashboardDocRef = adminDb.doc(DEFAULTS.DASHBOARD_DOC_PATH);
const seedSnapshotDocRef = adminDb.doc(DEFAULTS.SEED_SNAPSHOT_DOC_PATH);
const authDocRef = adminDb.doc(DEFAULTS.AUTH_DOC_PATH);

const pinLimiter = createRateLimiter();

let cachedAuthRecord = null;
let cachedAuthFetchedAt = 0;
const AUTH_CACHE_TTL_MS = 10_000;

async function loadAuthRecord(force = false) {
  const now = Date.now();
  if (!force && cachedAuthRecord && now - cachedAuthFetchedAt < AUTH_CACHE_TTL_MS) {
    return cachedAuthRecord;
  }
  const snap = await authDocRef.get();
  cachedAuthRecord = snap.exists ? snap.data() : null;
  cachedAuthFetchedAt = now;
  return cachedAuthRecord;
}

async function getSeedFallback() {
  const snap = await seedSnapshotDocRef.get();
  if (snap.exists) {
    return normalizeDashboardState(snap.data(), createSampleSeed());
  }
  return createSampleSeed();
}

async function ensureDashboardDocument() {
  const snap = await dashboardDocRef.get();
  if (snap.exists) {
    return normalizeDashboardState(snap.data(), createSampleSeed());
  }
  const seed = await getSeedFallback();
  await dashboardDocRef.set(seed);
  return seed;
}

function setSessionCookie(res, token) {
  const isProd = Boolean(process.env.K_SERVICE) || process.env.NODE_ENV === 'production';
  const parts = [
    `${DEFAULTS.COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${LIMITS.COOKIE_MAX_AGE_SECONDS}`,
  ];
  if (isProd) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(res) {
  const isProd = Boolean(process.env.K_SERVICE) || process.env.NODE_ENV === 'production';
  const parts = [
    `${DEFAULTS.COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (isProd) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function getClientIp(req) {
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return fwd || req.socket?.remoteAddress || 'unknown';
}

async function requireAuth(req, res, next) {
  try {
    const authRecord = await loadAuthRecord();
    if (!authRecord || !authRecord.pinHash) {
      return res.status(401).json({ error: '패스코드 설정이 필요합니다.', needsSetup: true });
    }
    const token = extractRequestToken(req);
    if (!verifyDeviceToken(token, authRecord.tokenSecret, authRecord.pinVersion)) {
      return res.status(401).json({ error: '패스코드 인증이 필요합니다.' });
    }
    req.authRecord = authRecord;
    return next();
  } catch (err) {
    console.error('Auth verification error:', err);
    return res.status(500).json({ error: '인증 확인 중 오류가 발생했습니다.' });
  }
}

function validatePinFormat(pin) {
  const s = String(pin ?? '').trim();
  if (s.length < LIMITS.PIN_MIN_LEN || s.length > LIMITS.PIN_MAX_LEN) {
    return { ok: false, error: `패스코드는 ${LIMITS.PIN_MIN_LEN}~${LIMITS.PIN_MAX_LEN}자리로 입력해 주세요.` };
  }
  return { ok: true, value: s };
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use((_req, res, next) => {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

app.use(
  compression({
    filter: (req, res) => {
      if (req.path.endsWith('/stream')) return false;
      return compression.filter(req, res);
    },
  })
);

const jsonParser = express.json({ limit: '4mb' });

app.get(API_PATHS.healthz, (_req, res) => {
  res.status(200).json({ ok: true, service: 'master-dashboard' });
});

app.get(API_PATHS.authStatus, async (req, res) => {
  try {
    const authRecord = await loadAuthRecord();
    if (!authRecord || !authRecord.pinHash) {
      return res.status(200).json({ initialized: false, authenticated: false });
    }
    const token = extractRequestToken(req);
    const authenticated = verifyDeviceToken(token, authRecord.tokenSecret, authRecord.pinVersion);
    return res.status(200).json({ initialized: true, authenticated });
  } catch (err) {
    console.error('Auth status error:', err);
    return res.status(500).json({ error: '상태 확인에 실패했습니다.' });
  }
});

app.post(API_PATHS.authVerify, jsonParser, async (req, res) => {
  try {
    const ip = getClientIp(req);
    const limit = pinLimiter.check(ip);
    if (!limit.allowed) {
      return res.status(429).json({ error: '시도 횟수를 초과했습니다. 잠시 후 다시 시도해 주세요.' });
    }

    const check = validatePinFormat(req.body?.pin);
    if (!check.ok) {
      return res.status(400).json({ error: check.error });
    }

    let authRecord = await loadAuthRecord(true);
    if (!authRecord || !authRecord.pinHash) {
      // First-time initialization if no PIN was pre-seeded
      const { salt, hash } = hashPin(check.value);
      authRecord = {
        pinSalt: salt,
        pinHash: hash,
        tokenSecret: crypto.randomBytes(32).toString('hex'),
        pinVersion: 1,
        updatedAt: new Date().toISOString(),
      };
      await authDocRef.set(authRecord);
      cachedAuthRecord = authRecord;
      cachedAuthFetchedAt = Date.now();
    } else if (!verifyPinHash(check.value, authRecord.pinSalt, authRecord.pinHash)) {
      pinLimiter.recordFailure(ip);
      return res.status(401).json({ error: '패스코드가 일치하지 않습니다.' });
    }

    pinLimiter.clear(ip);
    const token = signDeviceToken(authRecord.tokenSecret, authRecord.pinVersion);
    setSessionCookie(res, token);
    return res.status(200).json({ ok: true, token });
  } catch (err) {
    console.error('PIN verify error:', err);
    return res.status(500).json({ error: '인증 처리에 실패했습니다.' });
  }
});

app.post(API_PATHS.authChangePin, requireAuth, jsonParser, async (req, res) => {
  try {
    const currentPin = String(req.body?.currentPin ?? '').trim();
    const newPinCheck = validatePinFormat(req.body?.newPin);
    if (!newPinCheck.ok) {
      return res.status(400).json({ error: newPinCheck.error });
    }

    const authRecord = await loadAuthRecord(true);
    if (!verifyPinHash(currentPin, authRecord.pinSalt, authRecord.pinHash)) {
      return res.status(401).json({ error: '현재 패스코드가 일치하지 않습니다.' });
    }

    const { salt, hash } = hashPin(newPinCheck.value);
    const nextRecord = {
      pinSalt: salt,
      pinHash: hash,
      tokenSecret: authRecord.tokenSecret || crypto.randomBytes(32).toString('hex'),
      pinVersion: (Number(authRecord.pinVersion) || 1) + 1,
      updatedAt: new Date().toISOString(),
    };
    await authDocRef.set(nextRecord);
    cachedAuthRecord = nextRecord;
    cachedAuthFetchedAt = Date.now();

    const token = signDeviceToken(nextRecord.tokenSecret, nextRecord.pinVersion);
    setSessionCookie(res, token);
    return res.status(200).json({ ok: true, token });
  } catch (err) {
    console.error('Change PIN error:', err);
    return res.status(500).json({ error: '패스코드 변경에 실패했습니다.' });
  }
});

app.post(API_PATHS.authLogout, (_req, res) => {
  clearSessionCookie(res);
  res.status(200).json({ ok: true });
});

app.get(API_PATHS.dashboard, requireAuth, async (_req, res) => {
  try {
    const state = await ensureDashboardDocument();
    return res.status(200).json({ state });
  } catch (err) {
    console.error('GET dashboard error:', err);
    return res.status(500).json({ error: '데이터를 불러오지 못했습니다.' });
  }
});

app.get(API_PATHS.dashboardStream, requireAuth, async (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  let closed = false;
  const sendEvent = (eventName, payload) => {
    if (closed) return;
    res.write(`event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`);
  };

  try {
    await ensureDashboardDocument();
  } catch (err) {
    console.error('SSE init error:', err);
  }

  const unsubscribe = dashboardDocRef.onSnapshot(
    (snap) => {
      if (!snap.exists) return;
      const state = normalizeDashboardState(snap.data(), createSampleSeed());
      sendEvent(SSE_EVENTS.SNAPSHOT, { state });
    },
    (err) => {
      console.error('Firestore snapshot error:', err);
    }
  );

  const pingTimer = setInterval(() => {
    sendEvent(SSE_EVENTS.PING, { t: Date.now() });
  }, LIMITS.SSE_PING_INTERVAL_MS);

  req.on('close', () => {
    closed = true;
    clearInterval(pingTimer);
    unsubscribe();
  });
});

app.post(API_PATHS.dashboardMutate, requireAuth, jsonParser, async (req, res) => {
  try {
    const action = req.body;
    const updatedState = await adminDb.runTransaction(async (tx) => {
      const snap = await tx.get(dashboardDocRef);
      const current = snap.exists
        ? normalizeDashboardState(snap.data(), createSampleSeed())
        : await getSeedFallback();
      const next = applyDashboardMutation(current, action);
      tx.set(dashboardDocRef, next);
      return next;
    });
    return res.status(200).json({ state: updatedState });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '저장에 실패했습니다.';
    const status = err instanceof Error && !msg.includes('Firestore') ? 400 : 500;
    if (status === 500) console.error('Mutate error:', err);
    return res.status(status).json({ error: msg });
  }
});

app.post(API_PATHS.dashboardImport, requireAuth, jsonParser, async (req, res) => {
  try {
    const rawText = typeof req.body?.text === 'string' ? req.body.text : JSON.stringify(req.body?.state || {});
    const fallback = await getSeedFallback();
    const normalized = parseImportedJson(rawText, fallback);
    normalized.updatedAt = new Date().toISOString();
    await dashboardDocRef.set(normalized);
    return res.status(200).json({ state: normalized });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '데이터 불러오기에 실패했습니다.';
    return res.status(400).json({ error: msg });
  }
});

app.post(API_PATHS.dashboardReset, requireAuth, async (_req, res) => {
  try {
    const fresh = await getSeedFallback();
    fresh.updatedAt = new Date().toISOString();
    await dashboardDocRef.set(fresh);
    return res.status(200).json({ state: fresh });
  } catch (err) {
    console.error('Reset error:', err);
    return res.status(500).json({ error: '초기화에 실패했습니다.' });
  }
});

app.use(express.static(distDir, { maxAge: '1h', index: false }));

app.get('*', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

const port = Number(process.env.PORT) || 8080;
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.listen(port, host, () => {
  console.log(`Master Dashboard server running at http://localhost:${port}`);
});
