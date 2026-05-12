import { promises as fs } from 'node:fs';
import path from 'node:path';

const ENV_PATH = path.join(process.cwd(), '.env.local');

// 已知的占位符值，避免把 .env.local.example 中的样例值误判为"已配置"
const PLACEHOLDER_KEYS = new Set([
  'sk-your-key-from-gptsapi-net',
  'sk-xxx',
  'sk-...',
  'your-api-key',
  'your-key-here',
]);

export function isRealApiKey(key: string | undefined | null): key is string {
  if (!key) return false;
  const trimmed = key.trim();
  if (!trimmed) return false;
  if (PLACEHOLDER_KEYS.has(trimmed)) return false;
  // 占位符常见特征：包含 your、xxx、placeholder 等关键字
  if (/your[-_]?(api[-_]?)?key/i.test(trimmed)) return false;
  if (/placeholder/i.test(trimmed)) return false;
  return true;
}

export async function readEnvLocal(): Promise<Record<string, string>> {
  try {
    const raw = await fs.readFile(ENV_PATH, 'utf-8');
    const out: Record<string, string> = {};
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq <= 0) continue;
      const k = trimmed.slice(0, eq).trim();
      let v = trimmed.slice(eq + 1).trim();
      if (
        (v.startsWith('"') && v.endsWith('"')) ||
        (v.startsWith("'") && v.endsWith("'"))
      ) {
        v = v.slice(1, -1);
      }
      out[k] = v;
    }
    return out;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return {};
    throw err;
  }
}

export async function writeEnvLocal(updates: Record<string, string>): Promise<void> {
  const current = await readEnvLocal();
  const merged = { ...current, ...updates };
  const lines = Object.entries(merged)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${k}=${v}`);
  await fs.writeFile(ENV_PATH, lines.join('\n') + '\n', 'utf-8');
}

export function maskKey(key: string): string {
  if (!key) return '';
  if (key.length <= 8) return '****';
  return `${key.slice(0, 4)}****${key.slice(-4)}`;
}

export async function hasApiKey(): Promise<boolean> {
  if (isRealApiKey(process.env.GPTS_API_KEY)) return true;
  const env = await readEnvLocal();
  return isRealApiKey(env.GPTS_API_KEY);
}

export async function getApiKeyMasked(): Promise<string | null> {
  const fromProc = process.env.GPTS_API_KEY;
  if (isRealApiKey(fromProc)) return maskKey(fromProc);
  const env = await readEnvLocal();
  return isRealApiKey(env.GPTS_API_KEY) ? maskKey(env.GPTS_API_KEY) : null;
}
