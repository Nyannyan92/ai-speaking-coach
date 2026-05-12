import { NextRequest, NextResponse } from 'next/server';
import { getClient, MODELS } from '@/lib/openai';
import { EVAL_SYSTEM } from '@/lib/prompts';
import type { Evaluation } from '@/lib/types';
import { handleApiError } from '@/lib/server-error';

interface EvalBody {
  topic: string;
  aiQuestion: string;
  english: string;
  intentZh: string;
}

function safeParse(raw: string): Evaluation | null {
  try {
    const obj = JSON.parse(raw) as Partial<Evaluation>;
    if (
      obj &&
      (obj.matchesIntent === 'yes' ||
        obj.matchesIntent === 'partial' ||
        obj.matchesIntent === 'no') &&
      typeof obj.betterExpression === 'string' &&
      typeof obj.oralityTips === 'string'
    ) {
      return obj as Evaluation;
    }
  } catch {
    // ignore
  }
  return null;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as EvalBody;
    if (
      !body.topic ||
      !body.aiQuestion ||
      !body.english?.trim() ||
      !body.intentZh?.trim()
    ) {
      return NextResponse.json({ error: '参数缺失' }, { status: 400 });
    }

    const client = getClient();
    const completion = await client.chat.completions.create({
      model: MODELS.chat,
      temperature: 0.4,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: EVAL_SYSTEM },
        {
          role: 'user',
          content: JSON.stringify({
            topic: body.topic,
            aiQuestion: body.aiQuestion,
            english: body.english,
            intentZh: body.intentZh,
          }),
        },
      ],
    });
    const raw = completion.choices[0]?.message?.content ?? '';
    const evalObj = safeParse(raw);
    if (!evalObj) {
      return NextResponse.json(
        { error: '评估返回格式异常', raw },
        { status: 502 },
      );
    }
    return NextResponse.json(evalObj);
  } catch (err) {
    return handleApiError(err);
  }
}
