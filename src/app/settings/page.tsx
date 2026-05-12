'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function SettingsPage() {
  const [hasKey, setHasKey] = useState<boolean | null>(null);
  const [masked, setMasked] = useState<string | null>(null);
  const [apiKey, setApiKey] = useState('');
  const [baseUrl, setBaseUrl] = useState('https://api.gptsapi.net/v1');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null,
  );

  useEffect(() => {
    fetch('/api/settings')
      .then((r) => r.json())
      .then((d: { hasKey: boolean; masked: string | null }) => {
        setHasKey(d.hasKey);
        setMasked(d.masked);
      })
      .catch(() => setHasKey(false));
  }, []);

  async function handleSave() {
    if (!apiKey.trim()) {
      setMessage({ kind: 'err', text: 'API Key 不能为空' });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const r = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: apiKey.trim(), baseUrl: baseUrl.trim() }),
      });
      if (!r.ok) {
        const err = (await r.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || '保存失败');
      }
      setMessage({ kind: 'ok', text: '已保存到 .env.local，当前进程已生效' });
      setApiKey('');
      const refresh = await fetch('/api/settings').then((r) => r.json());
      setHasKey(refresh.hasKey);
      setMasked(refresh.masked);
    } catch (e) {
      setMessage({ kind: 'err', text: (e as Error).message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-primary">API Key 设置</h1>
        <Link
          href="/"
          className="rounded-lg border border-border bg-bg-card px-3 py-1.5 text-sm text-ink-secondary hover:bg-primary-muted"
        >
          ← 返回首页
        </Link>
      </div>

      <section className="mb-6 rounded-xl border border-border bg-bg-card p-5">
        <div className="text-sm text-ink-secondary">当前状态</div>
        {hasKey === null ? (
          <div className="mt-1 text-base">检查中…</div>
        ) : hasKey ? (
          <div className="mt-1 text-base">
            <span className="rounded-full bg-success/15 px-2.5 py-0.5 text-sm text-success">
              已配置
            </span>
            <span className="ml-3 font-mono text-ink-secondary">{masked}</span>
          </div>
        ) : (
          <div className="mt-1 text-base">
            <span className="rounded-full bg-warning/15 px-2.5 py-0.5 text-sm text-warning">
              未配置
            </span>
            <span className="ml-3 text-ink-secondary">
              请在下方填入 GPTS API Key
            </span>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-border bg-bg-card p-5">
        <label className="mb-2 block text-sm font-medium text-ink">GPTS_API_KEY</label>
        <input
          type="password"
          autoComplete="off"
          placeholder="sk-..."
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          className="w-full rounded-lg border border-border bg-white px-3 py-2 font-mono text-sm focus:border-primary focus:outline-none"
        />

        <label className="mb-2 mt-4 block text-sm font-medium text-ink">
          Base URL（一般无需修改）
        </label>
        <input
          type="text"
          value={baseUrl}
          onChange={(e) => setBaseUrl(e.target.value)}
          className="w-full rounded-lg border border-border bg-white px-3 py-2 font-mono text-sm focus:border-primary focus:outline-none"
        />

        <div className="mt-5 flex items-center gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="rounded-lg bg-primary px-5 py-2 text-sm font-medium text-white hover:bg-primary-light disabled:bg-primary-light"
          >
            {saving ? '保存中…' : '保存'}
          </button>
          {message && (
            <span
              className={
                message.kind === 'ok'
                  ? 'text-sm text-success'
                  : 'text-sm text-danger'
              }
            >
              {message.text}
            </span>
          )}
        </div>

        <div className="mt-6 space-y-2 border-t border-border pt-4 text-sm text-ink-secondary">
          <p>· 在 https://gptsapi.net 注册并充值后获取 API Key</p>
          <p>· 保存后会写入项目根目录的 .env.local，并立即在当前 dev 进程生效</p>
          <p>· 重启 npm run dev 时也会自动从 .env.local 读取</p>
          <p>· 需要 whisper-1（语音识别）与 tts-1（语音合成）权限</p>
        </div>
      </section>
    </main>
  );
}
