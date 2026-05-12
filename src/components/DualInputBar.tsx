'use client';

import VoiceRecorder from './VoiceRecorder';

interface Props {
  english: string;
  intentZh: string;
  onEnglishChange: (v: string) => void;
  onIntentZhChange: (v: string) => void;
  onSubmit: () => void;
  disabled: boolean;
  submitting: boolean;
  voiceEnabled: boolean;
}

export default function DualInputBar({
  english,
  intentZh,
  onEnglishChange,
  onIntentZhChange,
  onSubmit,
  disabled,
  submitting,
  voiceEnabled,
}: Props) {
  const canSubmit = english.trim().length > 0 && intentZh.trim().length > 0 && !disabled;

  return (
    <div className="rounded-xl border border-border bg-bg-card p-4 shadow-sm">
      <div className="mb-1 text-xs font-medium uppercase tracking-wider text-primary">
        本轮输入 · 先英文，再中文意图
      </div>

      <Field
        label="英文回复（即时反应）"
        value={english}
        onChange={onEnglishChange}
        placeholder="Type your immediate English response here..."
        rows={2}
        voiceEnabled={voiceEnabled}
        sttLang="en"
        disabled={disabled}
      />

      <Field
        label="中文真实意图"
        value={intentZh}
        onChange={onIntentZhChange}
        placeholder="你本来想表达什么？"
        rows={2}
        voiceEnabled={voiceEnabled}
        sttLang="zh"
        disabled={disabled}
      />

      <div className="mt-3 flex items-center justify-end gap-3">
        {!canSubmit && !submitting && (
          <span className="text-xs text-ink-secondary">两个输入框都填写后即可提交</span>
        )}
        <button
          type="button"
          onClick={onSubmit}
          disabled={!canSubmit || submitting}
          className="rounded-lg bg-primary px-5 py-2 text-sm font-medium text-white hover:bg-primary-light"
        >
          {submitting ? '提交中…' : '提交本轮'}
        </button>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  rows,
  voiceEnabled,
  sttLang,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  rows: number;
  voiceEnabled: boolean;
  sttLang: 'en' | 'zh';
  disabled: boolean;
}) {
  return (
    <div className="mt-3">
      <div className="mb-1 flex items-center justify-between">
        <label className="text-xs font-medium text-ink-secondary">{label}</label>
        {voiceEnabled && (
          <VoiceRecorder
            sttLang={sttLang}
            onTranscript={(text) => onChange(value ? `${value} ${text}` : text)}
            disabled={disabled}
          />
        )}
      </div>
      <textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        className="w-full resize-none rounded-lg border border-border bg-white px-3 py-2 text-sm leading-relaxed focus:border-primary focus:outline-none disabled:bg-bg/40"
      />
    </div>
  );
}
