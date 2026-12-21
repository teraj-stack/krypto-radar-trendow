import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const SESSION_COOKIE = 'kr_user_session_v1';
const OTP_COOKIE = 'kr_otp_challenge_v1';
const DATA_DIR = path.join(process.cwd(), '.data');
const SUBSCRIBERS_FILE = path.join(DATA_DIR, 'email-subscribers.json');
const KV_SUBSCRIBERS_KEY = 'kryptoradar:email-subscribers:v1';

let memorySubscribers = [];

function getKey() {
  const secret =
    process.env.AUTH_SECRET ||
    process.env.VAULT_SECRET ||
    'kryptoradar-pl-auth-session-key-change-in-vercel-env-2026';
  return crypto.createHash('sha256').update(secret).digest();
}

function encryptJson(obj) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getKey(), iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(obj), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.from(
    JSON.stringify({
      iv: iv.toString('hex'),
      tag: tag.toString('hex'),
      data: encrypted.toString('hex')
    })
  ).toString('base64url');
}

function decryptJson(token) {
  try {
    if (!token) return null;
    const decoded = JSON.parse(Buffer.from(token, 'base64url').toString('utf8'));
    if (!decoded?.iv || !decoded?.tag || !decoded?.data) return null;
    const decipher = crypto.createDecipheriv('aes-256-gcm', getKey(), Buffer.from(decoded.iv, 'hex'));
    decipher.setAuthTag(Buffer.from(decoded.tag, 'hex'));
    const plain = Buffer.concat([
      decipher.update(Buffer.from(decoded.data, 'hex')),
      decipher.final()
    ]);
    return JSON.parse(plain.toString('utf8'));
  } catch {
    return null;
  }
}

export function normalizeEmail(raw) {
  return String(raw || '').trim().toLowerCase();
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(email));
}

export function createOtpChallenge(email) {
  const cleanEmail = normalizeEmail(email);
  const code = String(crypto.randomInt(100000, 999999));
  const salt = crypto.randomBytes(12).toString('hex');
  const codeHash = crypto.createHmac('sha256', getKey()).update(`${cleanEmail}:${salt}:${code}`).digest('hex');
  const payload = {
    email: cleanEmail,
    salt,
    codeHash,
    exp: Date.now() + 15 * 60 * 1000 // ważny 15 minut
  };
  return { code, token: encryptJson(payload), exp: payload.exp };
}

export function writeOtpCookie(response, token) {
  response.cookies.set(OTP_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && Boolean(process.env.VERCEL),
    path: '/',
    maxAge: 60 * 15
  });
}

export function verifyOtpFromCookie(cookieStore, email, inputCode) {
  const raw = cookieStore.get(OTP_COOKIE)?.value;
  const parsed = decryptJson(raw);
  if (!parsed) return { ok: false, error: 'Kod wygasł lub nie został wysłany. Wyślij nowy kod na e-mail.' };
  if (Date.now() > Number(parsed.exp || 0)) {
    return { ok: false, error: 'Kod logowania wygasł (ważny 15 min). Poproś o nowy kod.' };
  }
  const cleanEmail = normalizeEmail(email);
  if (cleanEmail !== parsed.email) {
    return { ok: false, error: 'Adres e-mail nie zgadza się z adresem, na który wysłano kod.' };
  }
  const cleanCode = String(inputCode || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(cleanCode)) {
    return { ok: false, error: 'Wpisz poprawny 6-cyfrowy kod weryfikacyjny.' };
  }
  const expectedHash = crypto
    .createHmac('sha256', getKey())
    .update(`${cleanEmail}:${parsed.salt}:${cleanCode}`)
    .digest('hex');
  const a = Buffer.from(expectedHash, 'hex');
  const b = Buffer.from(parsed.codeHash, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, error: 'Nieprawidłowy kod weryfikacyjny. Sprawdź skrzynkę i spróbuj ponownie.' };
  }
  return { ok: true, email: cleanEmail };
}

export function readUserSession(cookieStore) {
  const raw = cookieStore.get(SESSION_COOKIE)?.value;
  const parsed = decryptJson(raw);
  if (!parsed?.email) return null;
  return {
    email: parsed.email,
    name: parsed.name || parsed.email.split('@')[0],
    loggedInAt: parsed.loggedInAt || new Date().toISOString(),
    divergenceAlertsEnabled: parsed.divergenceAlertsEnabled !== false,
    minProbability14d: Number(parsed.minProbability14d || 60),
    onlyStrongDivergences: parsed.onlyStrongDivergences !== false,
    sendWhenEmpty: Boolean(parsed.sendWhenEmpty)
  };
}

export function writeUserSession(response, user) {
  const token = encryptJson({
    email: normalizeEmail(user.email),
    name: user.name || normalizeEmail(user.email).split('@')[0],
    loggedInAt: user.loggedInAt || new Date().toISOString(),
    divergenceAlertsEnabled: user.divergenceAlertsEnabled !== false,
    minProbability14d: Number(user.minProbability14d || 60),
    onlyStrongDivergences: user.onlyStrongDivergences !== false,
    sendWhenEmpty: Boolean(user.sendWhenEmpty)
  });

  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && Boolean(process.env.VERCEL),
    path: '/',
    maxAge: 60 * 60 * 24 * 30 // 30 dni
  });
  // Czyścimy jednorazowy cookie OTP
  response.cookies.set(OTP_COOKIE, '', { path: '/', maxAge: 0 });
}

export function clearUserSession(response) {
  response.cookies.set(SESSION_COOKIE, '', { path: '/', maxAge: 0 });
  response.cookies.set(OTP_COOKIE, '', { path: '/', maxAge: 0 });
}

// Rejestr zalogowanych subskrybentów alertów e-mail (dla automatycznego Cron Vercel)
function hasRemoteKv() {
  return Boolean(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
}

async function kvRequest(commandPath, body = null) {
  const url = `${process.env.KV_REST_API_URL.replace(/\/$/, '')}${commandPath}`;
  const res = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: {
      Authorization: `Bearer ${process.env.KV_REST_API_TOKEN}`,
      ...(body ? { 'Content-Type': 'application/json' } : {})
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store'
  });
  if (!res.ok) throw new Error(`KV HTTP ${res.status}`);
  return res.json();
}

export async function loadSubscribers() {
  if (hasRemoteKv()) {
    try {
      const data = await kvRequest(`/get/${encodeURIComponent(KV_SUBSCRIBERS_KEY)}`);
      if (data?.result) {
        const parsed = typeof data.result === 'string' ? JSON.parse(data.result) : data.result;
        if (Array.isArray(parsed)) {
          memorySubscribers = parsed;
          return parsed;
        }
      }
    } catch {
      // fallback
    }
  }
  try {
    if (fs.existsSync(SUBSCRIBERS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(SUBSCRIBERS_FILE, 'utf8'));
      if (Array.isArray(parsed)) {
        memorySubscribers = parsed;
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return memorySubscribers;
}

export async function upsertSubscriber(user) {
  const cleanEmail = normalizeEmail(user.email);
  if (!isValidEmail(cleanEmail)) return null;
  const list = await loadSubscribers();
  const idx = list.findIndex((s) => s.email === cleanEmail);
  const record = {
    email: cleanEmail,
    name: user.name || cleanEmail.split('@')[0],
    divergenceAlertsEnabled: user.divergenceAlertsEnabled !== false,
    minProbability14d: Number(user.minProbability14d || 60),
    onlyStrongDivergences: user.onlyStrongDivergences !== false,
    sendWhenEmpty: Boolean(user.sendWhenEmpty),
    lastDigestAt: user.lastDigestAt || (idx >= 0 ? list[idx].lastDigestAt : null),
    updatedAt: new Date().toISOString()
  };
  const next = idx >= 0 ? list.map((s, i) => (i === idx ? record : s)) : [record, ...list].slice(0, 100);
  memorySubscribers = next;

  if (hasRemoteKv()) {
    try {
      await kvRequest(`/set/${encodeURIComponent(KV_SUBSCRIBERS_KEY)}`, next);
      return record;
    } catch {
      // fallback
    }
  }
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
    fs.writeFileSync(SUBSCRIBERS_FILE, JSON.stringify(next, null, 2), { mode: 0o600 });
  } catch {
    // ignore on read-only fs
  }
  return record;
}
