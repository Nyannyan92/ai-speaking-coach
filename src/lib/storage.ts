import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { Session, SessionSummary, Topic, Turn } from './types';

const DATA_DIR = path.join(process.cwd(), 'data');
const SESSIONS_DIR = path.join(DATA_DIR, 'sessions');
const TOPICS_PATH = path.join(DATA_DIR, 'topics.json');

async function ensureSessionsDir(): Promise<void> {
  await fs.mkdir(SESSIONS_DIR, { recursive: true });
}

export function buildSessionId(topicSlug: string): string {
  const now = new Date();
  const pad = (n: number) => n.toString().padStart(2, '0');
  const ts =
    `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}` +
    `T${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const safeSlug = topicSlug
    .toLowerCase()
    .replace(/[^\w-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'session';
  return `${ts}_${safeSlug}`;
}

function sessionFilePath(id: string): string {
  return path.join(SESSIONS_DIR, `${id}.json`);
}

export async function readSession(id: string): Promise<Session | null> {
  try {
    const raw = await fs.readFile(sessionFilePath(id), 'utf-8');
    return JSON.parse(raw) as Session;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw err;
  }
}

export async function writeSession(session: Session): Promise<void> {
  await ensureSessionsDir();
  session.updatedAt = new Date().toISOString();
  await fs.writeFile(
    sessionFilePath(session.id),
    JSON.stringify(session, null, 2),
    'utf-8',
  );
}

export async function listSessions(): Promise<SessionSummary[]> {
  await ensureSessionsDir();
  const files = await fs.readdir(SESSIONS_DIR);
  const out: SessionSummary[] = [];
  for (const f of files) {
    if (!f.endsWith('.json')) continue;
    try {
      const raw = await fs.readFile(path.join(SESSIONS_DIR, f), 'utf-8');
      const s = JSON.parse(raw) as Session;
      out.push({
        id: s.id,
        topicTitle: s.topic.title,
        role: s.role,
        status: s.status,
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
        turnsCount: s.turns.length,
      });
    } catch {
      // 跳过损坏文件
    }
  }
  out.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  return out;
}

export async function appendTurn(
  sessionId: string,
  turn: Turn,
): Promise<Session | null> {
  const s = await readSession(sessionId);
  if (!s) return null;
  s.turns.push(turn);
  await writeSession(s);
  return s;
}

export async function setSessionPendingAi(
  sessionId: string,
  pendingAi: string | undefined,
): Promise<Session | null> {
  const s = await readSession(sessionId);
  if (!s) return null;
  s.pendingAi = pendingAi;
  await writeSession(s);
  return s;
}

export async function setSessionStatus(
  sessionId: string,
  status: Session['status'],
): Promise<Session | null> {
  const s = await readSession(sessionId);
  if (!s) return null;
  s.status = status;
  await writeSession(s);
  return s;
}

export async function readTopics(): Promise<Topic[]> {
  try {
    const raw = await fs.readFile(TOPICS_PATH, 'utf-8');
    return JSON.parse(raw) as Topic[];
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw err;
  }
}

export async function findTopic(id: string): Promise<Topic | null> {
  const all = await readTopics();
  return all.find((t) => t.id === id) ?? null;
}
