import { NextRequest, NextResponse } from 'next/server';
import { getClient, MODELS } from '@/lib/openai';
import { handleApiError } from '@/lib/server-error';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const fd = await req.formData();
    const file = fd.get('file');
    const lang = (fd.get('lang') as string | null)?.toLowerCase();

    if (!(file instanceof File)) {
      return NextResponse.json({ error: '缺少音频文件' }, { status: 400 });
    }

    const client = getClient();
    const result = await client.audio.transcriptions.create({
      file,
      model: MODELS.whisper,
      language: lang === 'zh' || lang === 'en' ? lang : undefined,
      response_format: 'json',
    });

    return NextResponse.json({ text: result.text ?? '' });
  } catch (err) {
    return handleApiError(err);
  }
}
