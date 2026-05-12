'use client';

import { useRef, useState } from 'react';

interface Props {
  sttLang: 'en' | 'zh';
  onTranscript: (text: string) => void;
  disabled?: boolean;
}

export default function VoiceRecorder({ sttLang, onTranscript, disabled }: Props) {
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  async function start() {
    if (disabled || busy) return;
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = pickMime();
      const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      mediaRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        await upload();
      };

      recorder.start();
      setRecording(true);
    } catch (err) {
      setError((err as Error).message || '无法访问麦克风');
    }
  }

  function stop() {
    const r = mediaRef.current;
    if (r && r.state !== 'inactive') {
      r.stop();
    }
    setRecording(false);
  }

  async function upload() {
    setBusy(true);
    try {
      const blob = new Blob(chunksRef.current, {
        type: mediaRef.current?.mimeType || 'audio/webm',
      });
      const ext = blob.type.includes('mp4') ? 'm4a' : 'webm';
      const fd = new FormData();
      fd.append('file', new File([blob], `audio.${ext}`, { type: blob.type }));
      fd.append('lang', sttLang);
      const r = await fetch('/api/stt', { method: 'POST', body: fd });
      if (!r.ok) {
        const err = (await r.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || `STT 失败 (${r.status})`);
      }
      const data = (await r.json()) as { text: string };
      const text = data.text?.trim();
      if (text) onTranscript(text);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  let label = sttLang === 'en' ? '🎙 录英文' : '🎙 录中文';
  let cls = 'border-primary/30 bg-white text-primary hover:bg-primary-muted';
  if (recording) {
    label = '■ 停止';
    cls = 'recording-pulse border-danger/50 bg-danger/10 text-danger';
  } else if (busy) {
    label = '上传中…';
    cls = 'border-border bg-bg text-ink-secondary';
  }

  return (
    <div className="flex items-center gap-2">
      {error && <span className="text-xs text-danger">{error}</span>}
      <button
        type="button"
        onClick={() => (recording ? stop() : void start())}
        disabled={disabled || busy}
        className={`rounded-full border px-3 py-1 text-xs ${cls} disabled:opacity-50`}
      >
        {label}
      </button>
    </div>
  );
}

function pickMime(): string | null {
  if (typeof window === 'undefined') return null;
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/mpeg',
  ];
  for (const c of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c)) {
      return c;
    }
  }
  return null;
}
