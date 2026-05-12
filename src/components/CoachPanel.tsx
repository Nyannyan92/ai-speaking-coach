'use client';

import type { Evaluation, Turn } from '@/lib/types';
import StatusBadge from './StatusBadge';

interface Props {
  turns: Turn[];
  pendingEvaluation: Evaluation | null;
  evaluating: boolean;
  evalError: string | null;
  onRetry: () => void;
}

export default function CoachPanel({
  turns,
  pendingEvaluation,
  evaluating,
  evalError,
  onRetry,
}: Props) {
  const hasContent = turns.length > 0 || pendingEvaluation || evaluating || evalError;

  return (
    <aside className="flex h-full flex-col rounded-xl border border-border bg-bg-card">
      <header className="border-b border-border px-4 py-3">
        <div className="text-sm font-semibold text-primary">AI 助手 · 双轨评估</div>
        <div className="mt-0.5 text-xs text-ink-secondary">
          对照「英文输出」与「中文意图」给出更地道的表达
        </div>
      </header>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {!hasContent && (
          <div className="rounded-lg border border-dashed border-border p-4 text-sm text-ink-secondary">
            提交本轮回答后，这里会出现地道表达建议与口语点评。
          </div>
        )}

        {turns.map((t) => (
          <EvalCard key={t.index} index={t.index} evaluation={t.evaluation} />
        ))}

        {evaluating && (
          <div className="rounded-lg border border-border bg-white/60 p-4 text-sm text-ink-secondary">
            <div className="mb-1 font-medium text-ink">第 {turns.length + 1} 轮 · 评估中…</div>
            <div className="h-3 w-3/4 animate-pulse rounded bg-primary-muted" />
            <div className="mt-2 h-3 w-2/3 animate-pulse rounded bg-primary-muted" />
            <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-primary-muted" />
          </div>
        )}

        {pendingEvaluation && !evaluating && (
          <EvalCard
            index={turns.length + 1}
            evaluation={pendingEvaluation}
            highlight
          />
        )}

        {evalError && (
          <div className="rounded-lg border border-danger/40 bg-danger/10 p-4 text-sm">
            <div className="mb-2 font-medium text-danger">评估失败</div>
            <div className="mb-3 text-ink-secondary">{evalError}</div>
            <button
              type="button"
              onClick={onRetry}
              className="rounded-md border border-danger/40 bg-white px-3 py-1 text-xs text-danger hover:bg-danger/10"
            >
              重试本轮
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}

function EvalCard({
  index,
  evaluation,
  highlight,
}: {
  index: number;
  evaluation: Evaluation;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-lg border p-4 text-sm ${
        highlight
          ? 'border-primary/50 bg-primary-muted/40'
          : 'border-border bg-white/60'
      }`}
    >
      <div className="mb-2 flex items-center justify-between">
        <div className="font-medium text-ink">第 {index} 轮</div>
        <StatusBadge level={evaluation.matchesIntent} />
      </div>
      <div className="mb-2">
        <div className="mb-1 text-xs uppercase tracking-wider text-ink-secondary">
          更好表达
        </div>
        <div className="rounded bg-bg p-2 font-medium text-primary">
          {evaluation.betterExpression}
        </div>
      </div>
      <div>
        <div className="mb-1 text-xs uppercase tracking-wider text-ink-secondary">
          口语点评
        </div>
        <div className="leading-relaxed text-ink">{evaluation.oralityTips}</div>
      </div>
    </div>
  );
}
