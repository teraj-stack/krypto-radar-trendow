import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { readVaultFromCookieStore, writeVaultToResponse } from '@/lib/sessionVault';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    const body = await request.json();
    const cookieStore = await cookies();
    const vault = readVaultFromCookieStore(cookieStore);
    vault.demoEnabled = Boolean(body?.enabled);

    const response = NextResponse.json({ ok: true, demoEnabled: vault.demoEnabled });
    writeVaultToResponse(response, vault);
    return response;
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 400 });
  }
}
