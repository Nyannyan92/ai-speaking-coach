# AI 口语私教

本地运行的英语口语训练工具。左侧主对话区进行沉浸式 AI 角色扮演，右侧助手实时对照「英文即时输出」与「中文真实意图」，给出地道表达建议。

## 功能

- **沉浸式角色扮演** — AI 扮演对话角色，模拟真实场景对话
- **双轨实时反馈** — 右侧助手同步分析你的表达，指出更地道的说法
- **语音输入 / 输出** — 支持 Whisper 语音识别和 TTS 语音合成
- **预设话题库** — 内置多种练习场景，也可自定义话题
- **会话历史** — 本地保存每次练习记录

## 技术栈

- Next.js 15 + React 19 + TypeScript
- Tailwind CSS v4
- GPT-4o（对话 + 评估）/ whisper-1（语音识别）/ tts-1（语音合成）
- AI 服务：[gptsapi.net](https://gptsapi.net)（OpenAI 兼容协议，国内直连）

## 快速开始

```bash
npm install
cp .env.local.example .env.local
```

编辑 `.env.local` 填入你的 API Key，然后启动：

```bash
npm run dev
```

打开 http://localhost:3000 开始练习。

如未配置 Key，访问任意页面会自动跳转到 `/settings`，可在 Web UI 中填入并保存。

## 环境变量

```
GPTS_API_KEY=       # gptsapi.net 获取
GPTS_BASE_URL=      # 默认 https://api.gptsapi.net/v1
```

## 项目结构

```
src/
  app/          # Next.js 路由与 API
  components/   # UI 组件
  lib/          # 公共逻辑
data/
  topics.json   # 预设话题库
  sessions/     # 会话历史（本地，不提交到 Git）
docs/
  design-doc-2026-04-30.md  # 完整设计文档
```
