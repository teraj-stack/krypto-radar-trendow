import { NextResponse } from 'next/server';
import { getYoutubeChannelReviews, resolveChannelKey, YOUTUBE_CHANNELS } from '@/lib/channel321';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export async function GET(request, context) {
  try {
    const params = await context.params;
    const key = resolveChannelKey(params?.slug);
    if (!key || !YOUTUBE_CHANNELS[key]) {
      return NextResponse.json({ ok: false, error: 'Nieznany kanał YouTube.' }, { status: 404 });
    }
    const { searchParams } = new URL(request.url);
    const force = searchParams.get('force') === '1';
    const data = await getYoutubeChannelReviews(key, force);
    return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err.message || 'Nie udało się pobrać recenzji kanału YouTube.' },
      { status: 500 }
    );
  }
}

export async function POST(_request, context) {
  try {
    const params = await context.params;
    const key = resolveChannelKey(params?.slug);
    if (!key || !YOUTUBE_CHANNELS[key]) {
      return NextResponse.json({ ok: false, error: 'Nieznany kanał YouTube.' }, { status: 404 });
    }
    const data = await getYoutubeChannelReviews(key, true);
    return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err.message || 'Nie udało się odświeżyć recenzji kanału YouTube.' },
      { status: 500 }
    );
  }
}
