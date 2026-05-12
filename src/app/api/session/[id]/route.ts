import { NextRequest, NextResponse } from 'next/server';
import {
  appendTurn,
  readSession,
  setSessionPendingAi,
  setSessionStatus,
} from '@/lib/storage';
import type { Turn } from '@/lib/types';
import { handleApiError } from '@/lib/server-error';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const session = await readSession(id);
    if (!session) {
      return NextResponse.json({ error: '会话不存在' }, { status: 404 });
    }
    return NextResponse.json(session);
  } catch (err) {
    return handleApiError(err);
  }
}

interface PatchBody {
  turn?: Turn;
  status?: 'active' | 'finished';
  pendingAi?: string | null;
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const body = (await req.json().catch(() => ({}))) as PatchBody;

    let session = await readSession(id);
    if (!session) {
      return NextResponse.json({ error: '会话不存在' }, { status: 404 });
    }

    if (body.turn) {
      session = await appendTurn(id, body.turn);
    }
    if (body.pendingAi !== undefined) {
      session = await setSessionPendingAi(id, body.pendingAi ?? undefined);
    }
    if (body.status) {
      session = await setSessionStatus(id, body.status);
    }

    return NextResponse.json(session);
  } catch (err) {
    return handleApiError(err);
  }
}
