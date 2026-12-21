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

async function translateSinglePlToEn(text) {
  const clean = String(text || '').trim();
  if (!clean) return clean;
  if (translationCache.has(clean)) return translationCache.get(clean);

  // MyMemory ma limit ~500 znaków na zapytanie; dłuższe akapity dzielimy po zdaniach
  if (clean.length > 440) {
    const parts = clean.match(/[^.!?]+[.!?]*\s*/g) || [clean];
    const translatedParts = [];
    for (const part of parts) {
      const p = part.trim();
      if (!p) continue;
      translatedParts.push(await translateSinglePlToEn(p));
    }
    const joined = translatedParts.join(' ').trim();
    cacheSet(clean, joined);
    return joined;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(clean)}&langpair=pl|en`;
    const res = await fetch(url, {
      cache: 'no-store',
      signal: controller.signal,
      headers: { Accept: 'application/json' }
    });
    if (!res.ok) return clean;
    const json = await res.json();
    const translated = json?.responseData?.translatedText;
    if (
      typeof translated === 'string' &&
      translated.trim() &&
      !translated.includes('MYMEMORY WARNING') &&
      !translated.includes('QUERY LENGTH LIMIT')
    ) {
      const out = translated.trim();
      cacheSet(clean, out);
      return out;
    }
    return clean;
  } catch {
    return clean;
  } finally {
    clearTimeout(timer);
  }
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
