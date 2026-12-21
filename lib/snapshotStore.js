import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), '.data');
const SNAPSHOT_FILE = path.join(DATA_DIR, 'snapshots.json');
const KV_KEY = 'kryptoradar:snapshots:v1';

// Fallback w pamięci (gdy uruchomione na Vercel bez podpiętego Upstash Redis/KV)
let memorySnapshots = [];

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

export async function loadSnapshots() {
  if (hasRemoteKv()) {
    try {
      const data = await kvRequest(`/get/${encodeURIComponent(KV_KEY)}`);
      if (data?.result) {
        const parsed = typeof data.result === 'string' ? JSON.parse(data.result) : data.result;
        if (Array.isArray(parsed)) return parsed;
      }
      return [];
    } catch {
      return memorySnapshots;
    }
  }

  try {
    if (fs.existsSync(SNAPSHOT_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(SNAPSHOT_FILE, 'utf8'));
      if (Array.isArray(parsed)) {
        memorySnapshots = parsed;
        return parsed;
      }
    }
  } catch {
    // np. read-only FS na Vercel bez KV
  }
  return memorySnapshots;
}

export async function saveSnapshotRecord(snapshot) {
  const existing = await loadSnapshots();
  const updated = [snapshot, ...existing.filter((s) => s.id !== snapshot.id)].slice(0, 60);
  memorySnapshots = updated;

  if (hasRemoteKv()) {
    try {
      await kvRequest(`/set/${encodeURIComponent(KV_KEY)}`, updated);
      return { storage: 'vercel-kv', count: updated.length };
    } catch {
      return { storage: 'memory', count: updated.length };
    }
  }

  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
    fs.writeFileSync(SNAPSHOT_FILE, JSON.stringify(updated, null, 2), { mode: 0o600 });
    return { storage: 'local-file', count: updated.length };
  } catch {
    return { storage: 'memory', count: updated.length };
  }
}

export function buildSnapshotFromOverview(overview, source = 'manual') {
  return {
    id: `snap-${Date.now()}`,
    createdAt: new Date().toISOString(),
    source,
    newsSentiment: overview.marketPulse?.newsSummary?.sentimentIndex ?? 50,
    strongSignalsCount: overview.marketPulse?.strongSignalsCount ?? 0,
    top8: (overview.topOpportunities || []).slice(0, 8).map((c, idx) => ({
      pos: idx + 1,
      id: c.id,
      symbol: c.symbol,
      name: c.name,
      rank: c.rank,
      priceAtSnapshot: c.price,
      score: c.scores.composite,
      upwardChance: c.prediction.upwardChance,
      expectedMin: c.prediction.expectedAmplitudeMin,
      expectedMax: c.prediction.expectedAmplitudeMax
    }))
  };
}

/**
 * Porównuje zapisane migawki Top 8 z aktualnymi cenami na żywo (realna weryfikacja skuteczności w czasie).
 */
export function evaluateSnapshots(snapshots, currentPriceById) {
  return (snapshots || []).map((snap) => {
    const evaluated = (snap.top8 || []).map((item) => {
      const nowPrice = currentPriceById[item.id] ?? null;
      const changePct =
        nowPrice != null && item.priceAtSnapshot > 0
          ? Number((((nowPrice - item.priceAtSnapshot) / item.priceAtSnapshot) * 100).toFixed(2))
          : null;
      return { ...item, currentPrice: nowPrice, realizedChangePct: changePct };
    });
    const valid = evaluated.filter((x) => x.realizedChangePct != null);
    const winners = valid.filter((x) => x.realizedChangePct > 0).length;
    const avgReturnPct = valid.length
      ? Number((valid.reduce((s, x) => s + x.realizedChangePct, 0) / valid.length).toFixed(2))
      : null;
    const bestCoin = valid.length
      ? valid.slice().sort((a, b) => b.realizedChangePct - a.realizedChangePct)[0]
      : null;

    return {
      ...snap,
      top8: evaluated,
      evaluation: {
        winnersCount: winners,
        totalEvaluated: valid.length,
        avgReturnPct,
        bestSymbol: bestCoin?.symbol || null,
        bestReturnPct: bestCoin?.realizedChangePct ?? null
      }
    };
  });
}

export function getStorageModeLabel() {
  if (hasRemoteKv()) return 'Vercel KV / Upstash Redis (trwałe w chmurze)';
  if (process.env.VERCEL) return 'Pamięć sesji serverless (dodaj KV_REST_API_URL w Vercel dla trwałości)';
  return 'Lokalna baza migawek (.data/snapshots.json)';
}
