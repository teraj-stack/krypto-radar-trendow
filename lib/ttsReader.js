'use client';

/**
 * Lekki, niezawodny moduł lektora AI (Web Speech API — 0 kosztów API, 100% lokalnie i na Vercel).
 * - Automatycznie dobiera naturalny polski głos (Zosia / Paulina / Ewa / Google polski) dla PL
 *   oraz naturalny głos angielski dla trybu EN.
 * - Dzieli dłuższe syntezy na zdania (<= 220 znaków), eliminując bug ucinania po 15 s w Chrome/Safari.
 */

let activeJobId = null;
let keepAliveTimer = null;

export function isTtsSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

function pickBestVoice(langCode = 'pl') {
  if (!isTtsSupported()) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;

  const isPl = langCode !== 'en';
  const preferred = isPl
    ? ['zosia', 'paulina', 'ewa', 'krzysztof', 'marek', 'google polski', 'pl-pl']
    : ['samantha', 'daniel', 'karen', 'google us english', 'en-us', 'en-gb'];

  const matching = voices.filter((v) =>
    isPl ? /^pl\b/i.test(v.lang || '') : /^en\b/i.test(v.lang || '')
  );
  const pool = matching.length ? matching : voices;

  for (const hint of preferred) {
    const found = pool.find(
      (v) =>
        (v.name || '').toLowerCase().includes(hint) ||
        (v.lang || '').toLowerCase().includes(hint)
    );
    if (found) return found;
  }
  return pool[0] || null;
}

function splitSpeechSentences(text, maxLen = 210) {
  const clean = String(text || '')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[*#_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return [];
  const raw = clean.match(/[^.!?…]+[.!?…]*\s*/g) || [clean];
  const chunks = [];
  let buf = '';
  for (const s of raw) {
    const piece = s.trim();
    if (!piece) continue;
    if (piece.length > maxLen) {
      if (buf) {
        chunks.push(buf);
        buf = '';
      }
      let idx = 0;
      while (idx < piece.length) {
        let end = Math.min(piece.length, idx + maxLen);
        if (end < piece.length) {
          const sp = piece.lastIndexOf(' ', end);
          if (sp > idx + 40) end = sp;
        }
        chunks.push(piece.slice(idx, end).trim());
        idx = end;
      }
      continue;
    }
    const cand = buf ? `${buf} ${piece}` : piece;
    if (cand.length <= maxLen) buf = cand;
    else {
      if (buf) chunks.push(buf);
      buf = piece;
    }
  }
  if (buf) chunks.push(buf);
  return chunks;
}

export function stopTts() {
  activeJobId = null;
  if (keepAliveTimer) {
    clearInterval(keepAliveTimer);
    keepAliveTimer = null;
  }
  if (isTtsSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

export function speakTts({ id, text, lang = 'pl', rate = 1.05, onStart, onEnd, onError }) {
  if (!isTtsSupported()) {
    if (onError) onError('Przeglądarka nie obsługuje syntezatora mowy (Web Speech API).');
    return false;
  }

  // Jeśli kliknięto ten sam element, który aktualnie czyta -> zatrzymaj
  if (activeJobId && activeJobId === id) {
    stopTts();
    if (onEnd) onEnd();
    return false;
  }

  stopTts();
  const chunks = splitSpeechSentences(text, 210);
  if (!chunks.length) {
    if (onEnd) onEnd();
    return false;
  }

  const myJobId = id || `tts_${Date.now()}`;
  activeJobId = myJobId;
  const targetLang = lang === 'en' ? 'en-US' : 'pl-PL';
  const voice = pickBestVoice(lang);

  let idx = 0;
  let started = false;

  // Obejście bugu pauzy Chrome po ~15 s czytania długich akapitów
  keepAliveTimer = setInterval(() => {
    if (activeJobId !== myJobId) {
      clearInterval(keepAliveTimer);
      keepAliveTimer = null;
      return;
    }
    try {
      if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    } catch {
      // ignore
    }
  }, 8000);

  function speakNext() {
    if (activeJobId !== myJobId) return;
    if (idx >= chunks.length) {
      stopTts();
      if (onEnd) onEnd();
      return;
    }

    const utt = new SpeechSynthesisUtterance(chunks[idx++]);
    utt.lang = voice?.lang || targetLang;
    if (voice) utt.voice = voice;
    utt.rate = Math.max(0.75, Math.min(1.6, Number(rate) || 1.05));
    utt.pitch = 1.0;

    utt.onstart = () => {
      if (!started && activeJobId === myJobId) {
        started = true;
        if (onStart) onStart(myJobId);
      }
    };
    utt.onend = () => {
      if (activeJobId === myJobId) speakNext();
    };
    utt.onerror = () => {
      if (activeJobId === myJobId) {
        stopTts();
        if (onEnd) onEnd();
      }
    };

    try {
      window.speechSynthesis.speak(utt);
    } catch {
      stopTts();
      if (onEnd) onEnd();
    }
  }

  // Natychmiast zasygnalizuj start UI (w niektórych przeglądarkach onstart odpala po 100ms)
  if (onStart) onStart(myJobId);
  speakNext();
  return true;
}
