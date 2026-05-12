'use client';

import type { Turn } from '@/lib/types';
import PlayButton from './PlayButton';

interface Props {
  turns: Turn[];
  pendingAi?: string;
  showContinueButton: boolean;
  onContinue: () => void;
  generating: boolean;
  ttsEnabled: boolean;
}

export default function ChatPanel({
  turns,
  pendingAi,
  showContinueButton,
  onContinue,
  generating,
  ttsEnabled,
}: Props) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 space-y-5 overflow-y-auto px-1 pb-4">
        {turns.map((t) => (
          <div key={t.index} className="space-y-3">
            <Bubble side="ai">
              <div className="flex items-start justify-between gap-3">
                <div className="leading-relaxed">{t.ai.text}</div>
                {ttsEnabled && <PlayButton text={t.ai.text} />}
              </div>
            </Bubble>
            <Bubble side="user">
              <div className="leading-relaxed">{t.user.english.text}</div>
              {t.user.intentZh.text && (
                <div className="mt-2 border-l-2 border-accent/40 pl-3 text-sm text-ink-secondary">
                  意图：{t.user.intentZh.text}
                </div>
              )}
            </Bubble>
          </div>
        ))}

        {pendingAi && (
          <Bubble side="ai">
            <div className="flex items-start justify-between gap-3">
              <div className="leading-relaxed">{pendingAi}</div>
              {ttsEnabled && <PlayButton text={pendingAi} autoPlay />}
            </div>
          </Bubble>
        )}

        {generating && (
          <Bubble side="ai">
            <div className="text-ink-secondary">AI 正在思考…</div>
          </Bubble>
        )}
      </div>

      {showContinueButton && (
        <div className="flex justify-center border-t border-border pt-3">
          <button
            type="button"
            onClick={onContinue}
            disabled={generating}
            className="rounded-full bg-primary px-5 py-2 text-sm font-medium text-white shadow-sm hover:bg-primary-light"
          >
            {generating ? '生成中…' : '➤ 继续 · 让 AI 接话'}
          </button>
        </div>
      )}
    </div>
  );
}

function Bubble({ side, children }: { side: 'ai' | 'user'; children: React.ReactNode }) {
  if (side === 'ai') {
    return (
      <div className="flex">
        <div className="max-w-[85%] rounded-2xl rounded-tl-md border border-primary-muted bg-primary-muted px-4 py-3 text-ink">
          <div className="mb-1 text-xs font-medium text-primary">AI</div>
          {children}
        </div>
      </div>
    );
  }
  return (
    <div className="flex justify-end">
      <div className="max-w-[85%] rounded-2xl rounded-tr-md border border-border bg-bg-card px-4 py-3 text-ink">
        <div className="mb-1 text-xs font-medium text-accent">你</div>
        {children}
      </div>
    </div>
  );
}
