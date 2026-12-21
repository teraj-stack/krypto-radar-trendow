import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// Serwerowa pamięć podręczna tłumaczeń PL -> EN (maks. 2500 unikalnych wpisów)
const translationCache = new Map();
const MAX_CACHE = 2500;

function cacheSet(key, val) {
  if (translationCache.size >= MAX_CACHE) {
    const oldest = translationCache.keys().next().value;
    if (oldest !== undefined) translationCache.delete(oldest);
  }
  translationCache.set(key, val);
}

function splitIntoChunks(text, maxLen = 420) {
  if (text.length <= maxLen) return [text];
  const sentences = text.match(/[^.!?]+[.!?]*\s*/g) || [text];
  const chunks = [];
  let buf = '';
  for (const s of sentences) {
    const piece = s.trim();
    if (!piece) continue;
    if (piece.length > maxLen) {
      if (buf) {
        chunks.push(buf);
        buf = '';
      }
      let start = 0;
      while (start < piece.length) {
        let end = Math.min(piece.length, start + maxLen);
        if (end < piece.length) {
          const sp = piece.lastIndexOf(' ', end);
          if (sp > start + 60) end = sp;
        }
        const sub = piece.slice(start, end).trim();
        if (sub) chunks.push(sub);
        start = end;
      }
      continue;
    }
    const candidate = buf ? `${buf} ${piece}` : piece;
    if (candidate.length <= maxLen) {
      buf = candidate;
    } else {
      if (buf) chunks.push(buf);
      buf = piece;
    }
  }
  if (buf) chunks.push(buf);
  return chunks.length ? chunks : [text.slice(0, maxLen)];
}

async function fetchSingleChunkPlToEn(chunk) {
  if (translationCache.has(chunk)) return translationCache.get(chunk);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=pl|en`;
    const res = await fetch(url, {
      cache: 'no-store',
      signal: controller.signal,
      headers: { Accept: 'application/json' }
    });
    if (!res.ok) return chunk;
    const json = await res.json();
    const translated = json?.responseData?.translatedText;
    if (
      typeof translated === 'string' &&
      translated.trim() &&
      !translated.includes('MYMEMORY WARNING') &&
      !translated.includes('QUERY LENGTH LIMIT')
    ) {
      const out = translated.trim();
      cacheSet(chunk, out);
      return out;
    }
    return chunk;
  } catch {
    return chunk;
  } finally {
    clearTimeout(timer);
  }
}

async function translateSinglePlToEn(text) {
  const clean = String(text || '').trim();
  if (!clean) return clean;
  if (translationCache.has(clean)) return translationCache.get(clean);

  // Bezpieczny podział iteracyjny (0 rekurencji — brak ryzyka RangeError na tekstach bez kropek)
  const chunks = splitIntoChunks(clean, 420);
  if (chunks.length === 1) {
    return fetchSingleChunkPlToEn(chunks[0]);
  }
  const translatedParts = [];
  for (const chunk of chunks) {
    translatedParts.push(await fetchSingleChunkPlToEn(chunk));
  }
  const joined = translatedParts.join(' ').trim();
  cacheSet(clean, joined);
  return joined;
}

export async function POST(request) {
  try {
    const body = await request.json();
    const rawList = Array.isArray(body?.texts) ? body.texts : [];
    const unique = Array.from(
      new Set(
        rawList
          .map((s) => (typeof s === 'string' ? s.trim() : ''))
          .filter((s) => s.length >= 2 && s.length <= 1600)
      )
    ).slice(0, 45);

    if (!unique.length) {
      return NextResponse.json({ ok: true, translations: {} });
    }

    const translations = {};
    const concurrency = 6;
    let cursor = 0;

    async function worker() {
      while (cursor < unique.length) {
        const idx = cursor++;
        const src = unique[idx];
        translations[src] = await translateSinglePlToEn(src);
      }
    }

    await Promise.all(
      Array.from({ length: Math.min(concurrency, unique.length) }, () => worker())
    );

    return NextResponse.json(
      { ok: true, translations },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err.message || 'Translation failed', translations: {} },
      { status: 500 }
    );
  }
}
