'use client';

/**
 * Hybrydowy lektor głosowy AI dla KryptoRadar PL:
 * 1) Priorytet: realny strumień audio z POST /api/tts (natywny polski głos Apple Zosia/Ewa WAV lokalnie
 *    lub OpenAI TTS na Vercel) odtwarzany przez HTML5 <audio> — działa w 100% przeglądarek, także wbudowanych webview!
 * 2) Fallback (np. Vercel bez OPENAI_API_KEY): Web Speech API przeglądarki (Chrome/Safari/iOS/Android)
 *    z ochroną przed garbage-collection obiektów SpeechSynthesisUtterance i wyścigiem cancel().
 */

let activeJobId = null;
let activeAudio = null;
let activeAudioUrl = null;
let activeAbort = null;
let keepAliveTimer = null;
let startDelayTimer = null;
let cachedVoices = [];
let retainedUtterances = []; // zapobiega GC w Chromium/WebKit podczas czytania

export function isTtsSupported() {
  return typeof window !== 'undefined';
}

function loadVoices() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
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
    ? ['zosia', 'ewa', 'krzysztof', 'marek', 'google polski', 'pl-pl']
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
  if (activeAbort) {
    try {
      activeAbort.abort();
    } catch {
      // ignore
    }
    activeAbort = null;
  }
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.src = '';
    } catch {
      // ignore
    }
    activeAudio = null;
  }
  if (activeAudioUrl) {
    try {
      URL.revokeObjectURL(activeAudioUrl);
    } catch {
      // ignore
    }
    activeAudioUrl = null;
  }
  if (startDelayTimer) {
    clearTimeout(startDelayTimer);
    startDelayTimer = null;
  }
  if (keepAliveTimer) {
    clearInterval(keepAliveTimer);
    keepAliveTimer = null;
  }
  retainedUtterances = [];
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore
    }
  }
}

function speakViaBrowserSpeech({ myJobId, text, lang, rate, onEnd, onError }) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
    stopTts();
    if (onError) onError('Brak syntezatora mowy w tej przeglądarce.');
    if (onEnd) onEnd();
    return;
  }

  const chunks = splitSpeechSentences(text, 210);
  if (!chunks.length) {
    stopTts();
    if (onEnd) onEnd();
    return;
  }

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

  function nextChunk() {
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
    retainedUtterances.push(utt);

    utt.onend = () => {
      if (activeJobId === myJobId) nextChunk();
    };
    utt.onerror = (ev) => {
      if (activeJobId !== myJobId) return;
      const errCode = ev?.error || '';
      if (errCode === 'canceled' || errCode === 'interrupted') return;
      stopTts();
      if (onError) onError(errCode || 'TTS error');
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

  nextChunk();
}

export async function speakTts({ id, text, lang = 'pl', rate = 1.05, onStart, onEnd, onError }) {
  if (!isTtsSupported()) return false;

  if (activeJobId && activeJobId === id) {
    stopTts();
    if (onEnd) onEnd();
    return false;
  }

  stopTts();

  const clean = String(text || '').trim();
  if (!clean) {
    if (onEnd) onEnd();
    return false;
  }

  const myJobId = id || `tts_${Date.now()}`;
  activeJobId = myJobId;
  if (onStart) onStart(myJobId);

  // 1. Próba realnego audio z /api/tts (natywny głos Zosia/Ewa WAV lokalnie lub OpenAI MP3)
  const controller = new AbortController();
  activeAbort = controller;
  try {
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: clean, lang, rate }),
      signal: controller.signal
    });

    if (activeJobId !== myJobId) return false;

    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.startsWith('audio/')) {
      const blob = await res.blob();
      if (activeJobId !== myJobId) return false;

      const url = URL.createObjectURL(blob);
      activeAudioUrl = url;
      const audio = new Audio(url);
      activeAudio = audio;
      audio.preload = 'auto';

      audio.onended = () => {
        if (activeJobId === myJobId) {
          stopTts();
          if (onEnd) onEnd();
        }
      };
      audio.onerror = () => {
        if (activeJobId === myJobId) {
          stopTts();
          speakViaBrowserSpeech({ myJobId: id || `tts_${Date.now()}`, text: clean, lang, rate, onEnd, onError });
        }
      };

      try {
        await audio.play();
        return true;
      } catch {
        // Jeśli polityka autoplay zablokowała HTMLAudio -> fallback do Web Speech
      }
    }
  } catch {
    if (activeJobId !== myJobId) return false;
  } finally {
    if (activeAbort === controller) activeAbort = null;
  }

  if (activeJobId !== myJobId) return false;
  speakViaBrowserSpeech({ myJobId, text: clean, lang, rate, onEnd, onError });
  return true;
}
