'use client';

import { useEffect, useRef, useState } from 'react';

interface Props {
  text: string;
  autoPlay?: boolean;
  voice?: string;
}

export default function PlayButton({ text, autoPlay, voice }: Props) {
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errored, setErrored] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playedOnceRef = useRef(false);

  async function play() {
    if (!text.trim()) return;
    if (playing) {
      audioRef.current?.pause();
      audioRef.current = null;
      setPlaying(false);
      return;
    }
    setLoading(true);
    setErrored(false);
    try {
      const r = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voice }),
      });
      if (!r.ok) throw new Error(`TTS 失败 (${r.status})`);
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => {
        setPlaying(false);
        URL.revokeObjectURL(url);
      };
      audio.onerror = () => {
        setPlaying(false);
        setErrored(true);
        URL.revokeObjectURL(url);
      };
      await audio.play();
      setPlaying(true);
    } catch (err) {
      console.error(err);
      setErrored(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (autoPlay && !playedOnceRef.current && text.trim()) {
      playedOnceRef.current = true;
      void play();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlay, text]);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      audioRef.current = null;
    };
  }, []);

  let label = '▶︎';
  if (loading) label = '…';
  else if (playing) label = '⏸';
  else if (errored) label = '↻';

  return (
    <button
      type="button"
      onClick={() => void play()}
      disabled={loading}
      title={errored ? '朗读失败，点击重试' : playing ? '暂停' : '朗读'}
      className="shrink-0 rounded-full border border-primary/30 bg-white px-2 py-0.5 text-xs text-primary hover:bg-primary-muted disabled:opacity-50"
    >
      {label}
    </button>
  );
}
