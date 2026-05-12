import type { MatchLevel } from '@/lib/types';

const LABEL: Record<MatchLevel, { text: string; cls: string; mark: string }> = {
  yes: { text: '吻合', cls: 'bg-success/15 text-success', mark: '✓' },
  partial: { text: '部分吻合', cls: 'bg-warning/15 text-warning', mark: '△' },
  no: { text: '偏差', cls: 'bg-danger/15 text-danger', mark: '✗' },
};

export default function StatusBadge({ level }: { level: MatchLevel }) {
  const info = LABEL[level];
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${info.cls}`}>
      {info.mark} {info.text}
    </span>
  );
}
