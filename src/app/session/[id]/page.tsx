'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import ChatPanel from '@/components/ChatPanel';
import CoachPanel from '@/components/CoachPanel';
import DualInputBar from '@/components/DualInputBar';
import type { Evaluation, Session, Turn } from '@/lib/types';

type Phase =
  | 'loading'
  | 'waiting_user'
  | 'submitting'
  | 'wait_continue'
  | 'generating_next'
  | 'finished'
  | 'error';

export default function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();

  const [phase, setPhase] = useState<Phase>('loading');
  const [session, setSession] = useState<Session | null>(null);
  const [english, setEnglish] = useState('');
  const [intentZh, setIntentZh] = useState('');
  const [pendingEvaluation, setPendingEvaluation] = useState<Evaluation | null>(null);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [coachOpenMobile, setCoachOpenMobile] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [ttsEnabled, setTtsEnabled] = useState(true);

  useEffect(() => {
    void loadSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function loadSession() {
    try {
      const r = await fetch(`/api/session/${id}`);
      if (r.status === 412) {
        router.push('/settings');
        return;
      }
      if (!r.ok) throw new Error(`加载失败 (${r.status})`);
      const s = (await r.json()) as Session;
      setSession(s);
      setPhase(s.status === 'finished' ? 'finished' : 'waiting_user');
    } catch (err) {
      setEvalError((err as Error).message);
      setPhase('error');
    }
  }

  async function handleSubmit() {
    if (!session?.pendingAi) return;
    setPhase('submitting');
    setEvalError(null);
    try {
      const r = await fetch('/api/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: session.topic.title,
          aiQuestion: session.pendingAi,
          english,
          intentZh,
        }),
      });
      if (r.status === 412) {
        router.push('/settings');
        return;
      }
      if (!r.ok) {
        const err = (await r.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || `评估失败 (${r.status})`);
      }
      const ev = (await r.json()) as Evaluation;
      setPendingEvaluation(ev);
      setPhase('wait_continue');
      setCoachOpenMobile(true);
    } catch (err) {
      setEvalError((err as Error).message);
      setPhase('waiting_user');
    }
  }

  async function handleContinue() {
    if (!session?.pendingAi || !pendingEvaluation) return;
    setPhase('generating_next');
    try {
      const newTurn: Turn = {
        index: session.turns.length + 1,
        ai: { text: session.pendingAi },
        user: {
          english: { text: english.trim() },
          intentZh: { text: intentZh.trim() },
        },
        evaluation: pendingEvaluation,
        timestamp: new Date().toISOString(),
      };

      const updatedHistory = [...session.turns, newTurn];

      // 并行：保存本轮 + 生成 AI 下一句
      const [, chatRes] = await Promise.all([
        fetch(`/api/session/${session.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ turn: newTurn }),
        }),
        fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: session.topic.title,
            description: session.topic.description,
            role: session.role,
            history: updatedHistory,
          }),
        }),
      ]);

      if (chatRes.status === 412) {
        router.push('/settings');
        return;
      }
      if (!chatRes.ok) {
        const err = (await chatRes.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || `生成下一轮失败 (${chatRes.status})`);
      }
      const { aiNext } = (await chatRes.json()) as { aiNext: string };

      await fetch(`/api/session/${session.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pendingAi: aiNext }),
      });

      setSession({
        ...session,
        turns: updatedHistory,
        pendingAi: aiNext,
        updatedAt: new Date().toISOString(),
      });
      setEnglish('');
      setIntentZh('');
      setPendingEvaluation(null);
      setPhase('waiting_user');
      setCoachOpenMobile(false);
    } catch (err) {
      setEvalError((err as Error).message);
      setPhase('wait_continue');
    }
  }

  async function handleFinish() {
    if (!session) return;
    if (!confirm('结束本次会话并保存？')) return;
    try {
      await fetch(`/api/session/${session.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'finished' }),
      });
    } catch {
      // ignore
    }
    router.push('/');
  }

  if (phase === 'loading') {
    return (
      <main className="flex min-h-screen items-center justify-center text-ink-secondary">
        加载会话中…
      </main>
    );
  }

  if (!session || phase === 'error') {
    return (
      <main className="mx-auto max-w-xl px-6 py-12">
        <div className="rounded-xl border border-danger/40 bg-danger/10 p-6">
          <div className="mb-2 text-lg font-semibold text-danger">会话加载失败</div>
          <div className="mb-4 text-sm text-ink-secondary">{evalError}</div>
          <Link href="/" className="text-primary underline">
            返回首页
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto flex h-screen max-w-7xl flex-col px-4 py-3 lg:px-6 lg:py-4">
      <header className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-bg-card px-4 py-2.5">
        <div className="flex items-center gap-3">
          <Link href="/" className="text-sm text-ink-secondary hover:text-primary">
            ←
          </Link>
          <div>
            <div className="text-sm font-semibold text-primary">
              {session.topic.title}
            </div>
            <div className="text-xs text-ink-secondary">
              角色：{session.role} · 第 {session.turns.length + 1} 轮
              {session.status === 'finished' && (
                <span className="ml-2 rounded bg-ink/10 px-1.5 py-0.5 text-[11px]">
                  已结束
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <Toggle label="🔊 自动朗读" checked={ttsEnabled} onChange={setTtsEnabled} />
          <Toggle label="🎙 语音输入" checked={voiceEnabled} onChange={setVoiceEnabled} />
          <button
            type="button"
            onClick={() => setCoachOpenMobile((v) => !v)}
            className="rounded-md border border-border bg-white px-2.5 py-1 text-xs text-ink hover:bg-primary-muted lg:hidden"
          >
            {coachOpenMobile ? '关闭评估' : '查看评估'}
          </button>
          {session.status !== 'finished' && (
            <button
              type="button"
              onClick={() => void handleFinish()}
              className="rounded-md border border-border bg-white px-2.5 py-1 text-xs text-ink hover:bg-primary-muted"
            >
              结束并保存
            </button>
          )}
        </div>
      </header>

      <div className="grid flex-1 grid-cols-1 gap-4 overflow-hidden lg:grid-cols-[1fr_360px]">
        <section className="flex h-full flex-col gap-3 overflow-hidden">
          <div className="flex-1 overflow-hidden rounded-xl border border-border bg-white/40 p-4">
            <ChatPanel
              turns={session.turns}
              pendingAi={session.pendingAi}
              showContinueButton={phase === 'wait_continue'}
              onContinue={() => void handleContinue()}
              generating={phase === 'generating_next'}
              ttsEnabled={ttsEnabled}
            />
          </div>

          {session.status !== 'finished' && (
            <DualInputBar
              english={english}
              intentZh={intentZh}
              onEnglishChange={setEnglish}
              onIntentZhChange={setIntentZh}
              onSubmit={() => void handleSubmit()}
              disabled={phase !== 'waiting_user'}
              submitting={phase === 'submitting'}
              voiceEnabled={voiceEnabled}
            />
          )}
        </section>

        <div
          className={`overflow-hidden ${
            coachOpenMobile
              ? 'fixed inset-x-0 bottom-0 top-0 z-30 bg-bg p-4 lg:static lg:p-0'
              : 'hidden lg:block'
          }`}
        >
          <CoachPanel
            turns={session.turns}
            pendingEvaluation={pendingEvaluation}
            evaluating={phase === 'submitting'}
            evalError={evalError}
            onRetry={() => void handleSubmit()}
          />
        </div>
      </div>
    </main>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`rounded-md border px-2.5 py-1 ${
        checked
          ? 'border-primary bg-primary-muted text-primary'
          : 'border-border bg-white text-ink-secondary'
      }`}
    >
      {label}
    </button>
  );
}
