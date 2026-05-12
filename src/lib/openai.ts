import OpenAI from 'openai';
import { isRealApiKey } from './settings';

const DEFAULT_BASE_URL = 'https://api.gptsapi.net/v1';

export class MissingApiKeyError extends Error {
  constructor() {
    super('GPTS_API_KEY 未配置，请前往 /settings 页面设置');
    this.name = 'MissingApiKeyError';
  }
}

export function getClient(): OpenAI {
  const apiKey = process.env.GPTS_API_KEY;
  // 同时拦截"未配置"和"占位符"两种情况，避免把请求送到上游再被 401 拒绝
  if (!isRealApiKey(apiKey)) {
    throw new MissingApiKeyError();
  }
  return new OpenAI({
    apiKey,
    baseURL: process.env.GPTS_BASE_URL || DEFAULT_BASE_URL,
  });
}

export const MODELS = {
  chat: 'gpt-4o',
  whisper: 'whisper-1',
  tts: 'tts-1',
} as const;

export const TTS_VOICE_DEFAULT = 'onyx';
