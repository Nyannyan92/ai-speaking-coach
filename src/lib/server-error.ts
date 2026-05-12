import { NextResponse } from 'next/server';
import { MissingApiKeyError } from './openai';

// 判断 OpenAI SDK 抛出的错误是否为"鉴权失败"（401 / Token is invalid 等）
function isUpstreamAuthError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { status?: number; code?: string; message?: string };
  if (e.status === 401) return true;
  if (typeof e.message === 'string') {
    const m = e.message.toLowerCase();
    if (m.includes('token is invalid')) return true;
    if (m.includes('invalid api key')) return true;
    if (m.includes('incorrect api key')) return true;
    if (m.startsWith('401 ')) return true;
  }
  return false;
}

export function handleApiError(err: unknown): NextResponse {
  if (err instanceof MissingApiKeyError) {
    return NextResponse.json(
      { error: err.message, code: 'NO_API_KEY' },
      { status: 412 },
    );
  }
  // 上游鉴权失败（key 错误 / 占位符 / 已过期）按"未配置"统一处理，
  // 让前端跳转到 /settings 引导用户重新填入正确的 key
  if (isUpstreamAuthError(err)) {
    console.error('[API ERROR] 上游鉴权失败:', err);
    return NextResponse.json(
      {
        error: 'GPTS_API_KEY 无效（上游返回 401 Token is invalid），请前往 /settings 重新配置',
        code: 'NO_API_KEY',
      },
      { status: 412 },
    );
  }
  const msg = err instanceof Error ? err.message : 'Unknown error';
  console.error('[API ERROR]', err);
  return NextResponse.json({ error: msg }, { status: 500 });
}
