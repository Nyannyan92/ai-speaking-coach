'use client';

import type { Topic } from '@/lib/types';

interface Props {
  topic: Topic;
  disabled?: boolean;
  onClick: () => void;
}

export default function TopicCard({ topic, disabled, onClick }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="group flex h-full flex-col rounded-xl border border-border bg-bg-card p-4 text-left transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-sm disabled:opacity-60"
    >
      <div className="text-sm font-semibold text-primary group-hover:text-primary-light">
        {topic.title}
      </div>
      <div className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
        {topic.description}
      </div>
      <div className="mt-3 flex items-center justify-between text-[11px] text-ink-secondary">
        <span className="rounded bg-primary-muted px-1.5 py-0.5 text-primary">
          {topic.defaultRole}
        </span>
        <span className="text-accent">→</span>
      </div>
    </button>
  );
}
