'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import TopicCard from '@/components/TopicCard';
import type { Session, Topic } from '@/lib/types';

interface Props {
  topics: Topic[];
  keyConfigured: boolean;
}

export default function HomeClient({ topics, keyConfigured }: Props) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [customTitle, setCustomTitle] = useState('');
  const [customRole, setCustomRole] = useState('');
  const [customDescription, setCustomDescription] = useState('');

  async function start(payload: Record<string, string | undefined>) {
    if (!keyConfigured) {
      router.push('/settings');
      return;
    }
    setCreating(true);
    setErrorMsg(null);
    try {
      const r = await fetch('/api/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (r.status === 412) {
        router.push('/settings');
        return;
      }
      if (!r.ok) {
        const err = (await r.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || `创建失败 (${r.status})`);
      }
      const s = (await r.json()) as Session;
      router.push(`/session/${s.id}`);
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setCreating(false);
    }
  }

  const grouped = groupByDifficulty(topics);

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <header className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-primary">
            双轨制 AI 口语私教
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            英文即时输出 vs 中文真实意图，对照纠偏，逼近 native 表达
          </p>
        </div>
        <Link
          href="/settings"
          className="rounded-lg border border-border bg-bg-card px-3 py-1.5 text-sm text-ink-secondary hover:bg-primary-muted"
        >
          设置 ⚙
        </Link>
      </header>

      {!keyConfigured && (
        <div className="mb-6 rounded-xl border border-warning/40 bg-warning/10 p-4 text-sm">
          <span className="font-medium text-warning">尚未配置 API Key。</span>{' '}
          <Link href="/settings" className="text-primary underline">
            前往 /settings 完成配置 →
          </Link>
        </div>
      )}

      {errorMsg && (
        <div className="mb-4 rounded-lg border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
          {errorMsg}
        </div>
      )}

      <section className="mb-10">
        <h2 className="mb-3 text-lg font-semibold text-ink">预设场景</h2>
        {topics.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-6 text-sm text-ink-secondary">
            暂无预设话题，请使用下方自定义话题开始练习
          </div>
        ) : (
          <div className="space-y-6">
            {(['beginner', 'intermediate', 'advanced'] as const).map((level) => {
              const list = grouped[level];
              if (!list || list.length === 0) return null;
              return (
                <div key={level}>
                  <div className="mb-2 text-xs font-medium uppercase tracking-wider text-ink-secondary">
                    {level === 'beginner'
                      ? '入门 · Beginner'
                      : level === 'intermediate'
                      ? '中级 · Intermediate'
                      : '高级 · Advanced'}
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {list.map((t) => (
                      <TopicCard
                        key={t.id}
                        topic={t}
                        disabled={creating}
                        onClick={() => void start({ topicId: t.id })}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-border bg-bg-card p-5">
        <h2 className="mb-3 text-lg font-semibold text-ink">自定义话题</h2>
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-secondary">
              场景 <span className="text-danger">*</span>
            </label>
            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="如：向投资人 pitch AI 产品"
              className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-secondary">
              对方角色（可选）
            </label>
            <input
              type="text"
              value={customRole}
              onChange={(e) => setCustomRole(e.target.value)}
              placeholder="如：Senior VC Partner"
              className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-secondary">
              背景描述（可选）
            </label>
            <textarea
              rows={2}
              value={customDescription}
              onChange={(e) => setCustomDescription(e.target.value)}
              placeholder="可选：补充上下文，让 AI 更好进入角色"
              className="w-full resize-none rounded-lg border border-border bg-white px-3 py-2 text-sm focus:border-primary focus:outline-none"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              disabled={creating || !customTitle.trim()}
              onClick={() =>
                void start({
                  customTitle: customTitle.trim(),
                  customDescription: customDescription.trim() || undefined,
                  role: customRole.trim() || undefined,
                })
              }
              className="rounded-lg bg-primary px-5 py-2 text-sm font-medium text-white hover:bg-primary-light"
            >
              {creating ? '创建中…' : '开始练习'}
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}

function groupByDifficulty(topics: Topic[]): Record<Topic['difficulty'], Topic[]> {
  const out: Record<Topic['difficulty'], Topic[]> = {
    beginner: [],
    intermediate: [],
    advanced: [],
  };
  for (const t of topics) out[t.difficulty].push(t);
  return out;
}
