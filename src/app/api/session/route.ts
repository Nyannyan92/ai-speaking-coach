import { NextRequest, NextResponse } from 'next/server';
import { getClient, MODELS } from '@/lib/openai';
import { OPENING_SYSTEM } from '@/lib/prompts';
import {
  buildSessionId,
  findTopic,
  listSessions,
  writeSession,
} from '@/lib/storage';
import type { Session } from '@/lib/types';
import { handleApiError } from '@/lib/server-error';

export async function GET() {
  try {
    const summaries = await listSessions();
    return NextResponse.json(summaries);
  } catch (err) {
    return handleApiError(err);
  }
}

interface CreateBody {
  topicId?: string;
  customTitle?: string;
  customDescription?: string;
  role?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as CreateBody;

    let topicTitle: string;
    let topicDesc: string | undefined;
    let role: string;
    let starter: string | undefined;
    let topicSlug: string;
    let topicSource: 'preset' | 'custom';
    let topicRefId: string | undefined;

    if (body.topicId) {
      const t = await findTopic(body.topicId);
      if (!t) {
        return NextResponse.json({ error: '话题不存在' }, { status: 404 });
      }
      topicTitle = t.title;
      topicDesc = t.description;
      role = body.role?.trim() || t.defaultRole;
      starter = t.starterPrompt;
      topicSlug = t.id;
      topicSource = 'preset';
      topicRefId = t.id;
    } else {
      const title = body.customTitle?.trim();
      if (!title) {
        return NextResponse.json(
          { error: '需要指定 topicId 或 customTitle' },
          { status: 400 },
        );
      }
      topicTitle = title;
      topicDesc = body.customDescription?.trim();
      role = body.role?.trim() || 'A friendly native English speaker';
      topicSlug = title;
      topicSource = 'custom';
    }

    const client = getClient();
    const completion = await client.chat.completions.create({
      model: MODELS.chat,
      temperature: 0.7,
      messages: [
        { role: 'system', content: OPENING_SYSTEM(role, topicTitle, starter) },
      ],
    });
    const opening =
      completion.choices[0]?.message?.content?.trim() ||
      `Hi! Let's start talking about ${topicTitle}. What comes to mind first?`;

    const id = buildSessionId(topicSlug);
    const now = new Date().toISOString();
    const session: Session = {
      id,
      topic: {
        source: topicSource,
        id: topicRefId,
        title: topicTitle,
        description: topicDesc,
      },
      role,
      createdAt: now,
      updatedAt: now,
      status: 'active',
      turns: [],
      pendingAi: opening,
    };
    await writeSession(session);
    return NextResponse.json(session);
  } catch (err) {
    return handleApiError(err);
  }
}
