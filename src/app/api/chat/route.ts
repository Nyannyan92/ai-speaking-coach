import { NextRequest, NextResponse } from 'next/server';
import { getClient, MODELS } from '@/lib/openai';
import { MAIN_SYSTEM } from '@/lib/prompts';
import type { Turn } from '@/lib/types';
import { handleApiError } from '@/lib/server-error';

interface ChatBody {
  topic: string;
  role: string;
  description?: string;
  history: Turn[];
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ChatBody;
    if (!body.topic || !body.role || !Array.isArray(body.history)) {
      return NextResponse.json({ error: '参数缺失' }, { status: 400 });
    }

    const client = getClient();
    const messages: { role: 'system' | 'user' | 'assistant'; content: string }[] = [
      { role: 'system', content: MAIN_SYSTEM(body.role, body.topic, body.description) },
    ];
    for (const t of body.history) {
      messages.push({ role: 'assistant', content: t.ai.text });
      messages.push({ role: 'user', content: t.user.english.text });
    }

    const completion = await client.chat.completions.create({
      model: MODELS.chat,
      temperature: 0.8,
      messages,
    });
    const aiNext = completion.choices[0]?.message?.content?.trim() ?? '';
    return NextResponse.json({ aiNext });
  } catch (err) {
    return handleApiError(err);
  }
}
