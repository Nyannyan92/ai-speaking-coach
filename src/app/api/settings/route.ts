import { NextRequest, NextResponse } from 'next/server';
import { getApiKeyMasked, hasApiKey, writeEnvLocal } from '@/lib/settings';

export async function GET() {
  const has = await hasApiKey();
  const masked = has ? await getApiKeyMasked() : null;
  return NextResponse.json({ hasKey: has, masked });
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    apiKey?: string;
    baseUrl?: string;
  };
  const apiKey = body.apiKey?.trim();
  if (!apiKey) {
    return NextResponse.json({ error: 'apiKey 必填' }, { status: 400 });
  }
  const updates: Record<string, string> = { GPTS_API_KEY: apiKey };
  if (body.baseUrl?.trim()) {
    updates.GPTS_BASE_URL = body.baseUrl.trim();
  }
  await writeEnvLocal(updates);
  process.env.GPTS_API_KEY = apiKey;
  if (updates.GPTS_BASE_URL) {
    process.env.GPTS_BASE_URL = updates.GPTS_BASE_URL;
  }
  return NextResponse.json({ ok: true });
}
