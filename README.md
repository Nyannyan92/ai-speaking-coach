# 双轨制 AI 口语私教

本地运行的英语口语训练工具，左侧主对话沉浸式 AI 角色扮演，右侧 AI 助手对照「英文即时输出」与「中文真实意图」给出地道表达。

## 快速开始

```bash
npm install
cp .env.local.example .env.local
# 编辑 .env.local 填入你的 GPTS_API_KEY
npm run dev
```

打开 http://localhost:3000 即可开始练习。

如未配置 Key，访问任意页面会自动跳转到 `/settings`，可在 Web UI 中填入并保存。

## 技术栈

- Next.js 15 + React 19 + TypeScript
- Tailwind CSS v4
- AI 服务：[gptsapi.net](https://gptsapi.net)（OpenAI 兼容协议，国内直连）
- 模型：GPT-4o（对话+评估）/ whisper-1（语音识别）/ tts-1（语音合成）

## 目录

- `docs/design-doc-2026-04-30.md` 完整设计文档
- `src/app/` 路由与 API
- `src/components/` UI 组件
- `src/lib/` 公共逻辑
- `data/topics.json` 预设话题库
- `data/sessions/` 会话历史 JSON
