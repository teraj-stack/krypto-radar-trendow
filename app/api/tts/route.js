import { NextResponse } from 'next/server';
import { execFile } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import crypto from 'crypto';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const execFileAsync = promisify(execFile);

function cleanSpeechText(raw = '') {
  return String(raw || '')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/[*#_`~]/g, '')
    .replace(/[„”«»]/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1600);
}

async function synthesizeMacOsWav(text, lang = 'pl', rate = 1.05) {
  const voiceCandidates =
    lang === 'en'
      ? ['Samantha', 'Daniel', 'Karen']
      : ['Zosia (Enhanced)', 'Ewa (Premium)', 'Zosia', 'Ewa'];
  const wpm = Math.max(130, Math.min(270, Math.round(182 * (Number(rate) || 1.05))));
  const tmpFile = path.join(os.tmpdir(), `kr-tts-${crypto.randomBytes(6).toString('hex')}.wav`);

  try {
    let generated = false;
    for (const voice of voiceCandidates) {
      try {
        await execFileAsync(
          '/usr/bin/say',
          ['-v', voice, '-r', String(wpm), '--file-format=WAVE', '--data-format=LEI16@22050', '-o', tmpFile, text],
          { timeout: 14000 }
        );
        generated = true;
        break;
      } catch {
        // spróbuj kolejny głos systemu
      }
    }
    if (!generated) {
      await execFileAsync(
        '/usr/bin/say',
        ['-r', String(wpm), '--file-format=WAVE', '--data-format=LEI16@22050', '-o', tmpFile, text],
        { timeout: 14000 }
      );
    }
    const buf = await fs.readFile(tmpFile);
    return buf;
  } finally {
    await fs.unlink(tmpFile).catch(() => {});
  }
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const text = cleanSpeechText(body?.text);
    const lang = body?.lang === 'en' ? 'en' : 'pl';
    const rate = Number(body?.rate) || 1.05;

    if (!text || text.length < 2) {
      return NextResponse.json({ ok: false, error: 'Brak tekstu do przeczytania.' }, { status: 400 });
    }

    // 1. Lokalny serwer macOS — natywny głos Apple (Zosia Enhanced / Ewa Premium) jako audio/wav
    if (process.platform === 'darwin') {
      try {
        const wav = await synthesizeMacOsWav(text, lang, rate);
        return new NextResponse(wav, {
          status: 200,
          headers: {
            'Content-Type': 'audio/wav',
            'Content-Length': String(wav.length),
            'Cache-Control': 'no-store'
          }
        });
      } catch {
        // fallback poniżej
      }
    }

    // 2. Opcjonalny OpenAI TTS na Vercel (jeśli ustawiono OPENAI_API_KEY)
    if (process.env.OPENAI_API_KEY) {
      try {
        const res = await fetch('https://api.openai.com/v1/audio/speech', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.OPENAI_API_KEY}`
          },
          body: JSON.stringify({
            model: 'tts-1',
            voice: 'nova',
            speed: Math.max(0.75, Math.min(1.5, rate)),
            input: text
          }),
          signal: AbortSignal.timeout(18000)
        });
        if (res.ok) {
          const mp3 = Buffer.from(await res.arrayBuffer());
          return new NextResponse(mp3, {
            status: 200,
            headers: {
              'Content-Type': 'audio/mpeg',
              'Content-Length': String(mp3.length),
              'Cache-Control': 'no-store'
            }
          });
        }
      } catch {
        // fallback do przeglądarki
      }
    }

    // 3. Brak lokalnego macOS say / OpenAI -> klient używa natywnego Web Speech API przeglądarki
    return NextResponse.json({ ok: false, fallback: 'browser' }, { status: 501 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, fallback: 'browser', error: err.message || 'TTS failed' },
      { status: 500 }
    );
  }
}
