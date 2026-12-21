import crypto from 'crypto';

const COOKIE_NAME = 'kr_vault_v1';

function getEncryptionKey() {
  const secret =
    process.env.VAULT_SECRET ||
    'kryptoradar-pl-local-dev-vault-key-change-in-vercel-env-2026';
  return crypto.createHash('sha256').update(secret).digest();
}

export function readVaultFromCookieStore(cookieStore) {
  try {
    const raw = cookieStore.get(COOKIE_NAME)?.value;
    if (!raw) return { accounts: {}, demoEnabled: false };
    const decoded = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8'));
    if (!decoded.iv || !decoded.tag || !decoded.data) {
      return { accounts: {}, demoEnabled: false };
    }
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      getEncryptionKey(),
      Buffer.from(decoded.iv, 'hex')
    );
    decipher.setAuthTag(Buffer.from(decoded.tag, 'hex'));
    const plain = Buffer.concat([
      decipher.update(Buffer.from(decoded.data, 'hex')),
      decipher.final()
    ]);
    const parsed = JSON.parse(plain.toString('utf8'));
    return {
      accounts: parsed.accounts || {},
      demoEnabled: Boolean(parsed.demoEnabled)
    };
  } catch {
    return { accounts: {}, demoEnabled: false };
  }
}

export function writeVaultToResponse(response, vaultPayload) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(vaultPayload), 'utf8'),
    cipher.final()
  ]);
  const tag = cipher.getAuthTag();
  const token = Buffer.from(
    JSON.stringify({
      iv: iv.toString('hex'),
      tag: tag.toString('hex'),
      data: encrypted.toString('hex')
    })
  ).toString('base64url');

  response.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && Boolean(process.env.VERCEL),
    path: '/',
    maxAge: 60 * 60 * 24 * 14
  });
}
