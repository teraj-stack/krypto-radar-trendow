import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { readVaultFromCookieStore, writeVaultToResponse } from '@/lib/sessionVault';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    const body = await request.json();
    const { exchangeId } = body || {};
    const cookieStore = await cookies();
    const vault = readVaultFromCookieStore(cookieStore);
    if (vault.accounts && vault.accounts[exchangeId]) {
      delete vault.accounts[exchangeId];
    }
    const response = NextResponse.json({ ok: true, exchangeId, connected: false });
    writeVaultToResponse(response, vault);
    return response;
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 400 });
  }
}
