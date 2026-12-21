'use client';

/**
 * Lekki, niezawodny moduł lektora AI (Web Speech API — 0 kosztów API, 100% lokalnie i na Vercel).
 * - Pre-load głosów przez `voiceschanged`, preferuje naturalny polski głos (Zosia / Paulina / Ewa / Google polski).
 * - Unika błędu Chromium (race condition przy `cancel()` tuż przed `speak()`).
 * - Dzieli dłuższe syntezy na zdania (<= 210 znaków) i utrzymuje `resume()` przeciwko limitowi 15 s Chrome.
 */

let activeJobId = null;
let keepAliveTimer = null;
let startDelayTimer = null;
let cachedVoices = [];

export function isTtsSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

function loadVoices() {
  if (!isTtsSupported()) return [];
  try {
    const list = window.speechSynthesis.getVoices() || [];
    if (list.length) cachedVoices = list;
  } catch {
    // ignore
  }
  return cachedVoices;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoices();
  try {
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
  } catch {
    // ignore
  }
}

function pickBestVoice(langCode = 'pl') {
  const voices = loadVoices();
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
  if (startDelayTimer) {
    clearTimeout(startDelayTimer);
    startDelayTimer = null;
  }
  if (keepAliveTimer) {
    clearInterval(keepAliveTimer);
    keepAliveTimer = null;
  }
  if (isTtsSupported()) {
    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }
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

  const wasBusy = Boolean(
    activeJobId ||
      window.speechSynthesis.speaking ||
      window.speechSynthesis.pending
  );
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

    utt.onend = () => {
      if (activeJobId === myJobId) speakNext();
    };
    utt.onerror = (ev) => {
      if (activeJobId !== myJobId) return;
      const errCode = ev?.error || '';
      if (errCode === 'canceled' || errCode === 'interrupted') return;
      stopTts();
      if (onError && errCode) onError(errCode);
      if (onEnd) onEnd();
    };

    try {
      window.speechSynthesis.speak(utt);
    } catch (err) {
      stopTts();
      if (onError) onError(err?.message || 'TTS error');
      if (onEnd) onEnd();
    }
  }

  if (onStart) onStart(myJobId);
  if (wasBusy) {
    startDelayTimer = setTimeout(() => {
      startDelayTimer = null;
      speakNext();
    }, 65);
  } else {
    speakNext();
  }
  return true;
}
