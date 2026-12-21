import { NextResponse } from 'next/server';
import { buildMarketOverview } from '@/lib/analyzer';
import {
  loadSnapshots,
  saveSnapshotRecord,
  buildSnapshotFromOverview,
  evaluateSnapshots,
  getStorageModeLabel
} from '@/lib/snapshotStore';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const [overview, rawSnapshots] = await Promise.all([
      buildMarketOverview(false),
      loadSnapshots()
    ]);

    // Jeśli brak jeszcze żadnej migawki, utwórz automatycznie pierwszą bazową migawkę startową
    let list = rawSnapshots;
    if (!list.length) {
      const initial = buildSnapshotFromOverview(overview, 'auto-start');
      await saveSnapshotRecord(initial);
      list = [initial];
    }

    const priceById = Object.fromEntries(overview.coins.map((c) => [c.id, c.price]));
    const evaluated = evaluateSnapshots(list, priceById);

    return NextResponse.json({
      ok: true,
      storageMode: getStorageModeLabel(),
      cronSchedule: 'Codziennie o 07:00 UTC (Vercel Cron Hobby: 0 7 * * *)',
      snapshots: evaluated
    });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}

export async function POST() {
  try {
    const overview = await buildMarketOverview(true);
    const snap = buildSnapshotFromOverview(overview, 'manual');
    const saved = await saveSnapshotRecord(snap);
    const all = await loadSnapshots();
    const priceById = Object.fromEntries(overview.coins.map((c) => [c.id, c.price]));
    return NextResponse.json({
      ok: true,
      saved,
      storageMode: getStorageModeLabel(),
      snapshots: evaluateSnapshots(all, priceById)
    });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
