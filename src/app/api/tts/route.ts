import { NextRequest, NextResponse } from 'next/server';
import { getClient, MODELS, TTS_VOICE_DEFAULT } from '@/lib/openai';
import { handleApiError } from '@/lib/server-error';

export const runtime = 'nodejs';

interface TTSBody {
  text: string;
  voice?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as TTSBody;
    if (!body.text?.trim()) {
      return NextResponse.json({ error: 'text 必填' }, { status: 400 });
    }
    const client = getClient();
    const speech = await client.audio.speech.create({
      model: MODELS.tts,
      voice: (body.voice || TTS_VOICE_DEFAULT) as
        | 'alloy'
        | 'ash'
        | 'coral'
        | 'echo'
        | 'fable'
        | 'onyx'
        | 'nova'
        | 'sage'
        | 'shimmer',
      input: body.text,
      response_format: 'mp3',
    });

    const buf = Buffer.from(await speech.arrayBuffer());
    return new NextResponse(buf, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
