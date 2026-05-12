# 英语口语双轨教练 设计文档

版本日期：2026-04-30
项目位置：`/Users/jingjingcai/cc101/口语学习/`
作者：蔡晶晶（与 Claude/Cursor 协作头脑风暴）

---

## 一、产品概览

### 1.1 一句话定位
本地运行的 AI 英语口语私教，采用**双轨制 Prompt 工作流**：主线沉浸式角色扮演对话，副线实时对照「英文即时输出」与「中文真实意图」，给出地道口语表达建议。

### 1.2 目标用户与场景
- 用户：需要在投行面试、跨境会议、海外出差、日常社交等场景做口语训练的中文母语者
- 核心痛点：能听懂、敢开口，但表达常带「中翻英」痕迹，缺少 Native 级纠偏
- 典型一次使用：选定话题（如「投行面试」）→ AI 用英文与我对话 → 我用语音/文字给英文回复并补充「我本来想说什么（中文）」→ 右侧 AI 助手判断英文是否传达了本意 + 给更自然的表达

### 1.3 MVP 范围
本次落地 = **切片 A + B + C**：

| 切片 | 内容 |
|------|------|
| A 文本核心 | 主对话 + 双轨评估 + 会话 JSON 持久化 |
| B 语音 | Whisper 录音转写、TTS 自动朗读 AI 发问 |
| C 话题库 | 预设 10-15 个场景卡片 + 自由输入话题 + 自定义角色 |

留待 V2：AI 推荐话题、历史会话回顾页、错误高频词统计、进步曲线。

---

## 二、关键技术决策（已确认）

| 维度 | 决策 | 理由 |
|------|------|------|
| 部署形态 | 纯本地 Web，浏览器访问 `localhost:3000` | 自用工具、不上线、零运维 |
| 框架 | Next.js 15 + App Router + TypeScript | 与个人网站同栈，未来可平滑迁移；Route Handler 自带 API 代理能力 |
| 样式 | Tailwind CSS（手写组件，不引 shadcn） | 保持轻量，零额外依赖 |
| AI 服务 | gptsapi.net（OpenAI 兼容协议） | 国内直连无需代理，一个 Key 调用 GPT-4o + Whisper + TTS |
| 模型 | GPT-4o（对话+评估）/ whisper-1（STT）/ tts-1（TTS, voice=`onyx`） | 综合质量与成本 |
| API Key 管理 | 服务端持有，写入 `.env.local`；提供 `/settings` 页面表单写入 | 防止 Key 泄漏到浏览器 |
| 存储 | 本地 JSON 文件（一会话一文件） | 可读、可备份、可 git 化、与本仓库风格一致 |
| 录音持久化 | 不保存音频，转写后丢弃 | 节省磁盘 |
| 话题来源 | 预设 + 自由输入 + 自定义角色（V2 再做 AI 推荐） | 冷热启动都覆盖 |
| 输入顺序 | 先英文 → 再中文意图（强制） | 抓住「第一反应」对照「真实意图」，避免中翻英习惯 |
| 评估时机 | 串行：评估出来后用户点「继续」才生成下一句 AI | 给阅读时间、节奏可控 |
| TTS | 默认开，AI 每发新问自动朗读，可点 ▶︎ 重播 | 沉浸式听感 |

---

## 三、整体架构

```mermaid
flowchart TB
    subgraph Browser["浏览器（localhost:3000）"]
        UI_Topic["话题选择首页"]
        UI_Main["主对话面板（左 70%）"]
        UI_Coach["AI 助手评估面板（右 30%）"]
        UI_Setting["API Key 设置页"]
    end

    subgraph NextServer["Next.js 服务端（同进程 Route Handler）"]
        API_Chat["/api/chat"]
        API_Eval["/api/evaluate"]
        API_STT["/api/stt"]
        API_TTS["/api/tts"]
        API_Session["/api/session"]
        API_Settings["/api/settings"]
    end

    subgraph Local["本地文件系统"]
        Sessions["data/sessions/*.json"]
        Topics["data/topics.json"]
        Env[".env.local（GPTS_API_KEY）"]
    end

    subgraph Remote["gptsapi.net"]
        GPT["GPT-4o"]
        Whisper["whisper-1"]
        TTS["tts-1 voice=onyx"]
    end

    UI_Topic --> API_Session
    UI_Main --> API_Chat
    UI_Main --> API_STT
    UI_Main --> API_TTS
    UI_Coach --> API_Eval
    UI_Setting --> API_Settings

    API_Chat --> GPT
    API_Eval --> GPT
    API_STT --> Whisper
    API_TTS --> TTS
    API_Session --> Sessions
    API_Session --> Topics
    API_Settings --> Env
    NextServer -. 启动时读取 .-> Env
```

---

## 四、目录结构

```
口语学习/
├── .env.local                          # GPTS_API_KEY=sk-xxx（不入 git）
├── .env.local.example                  # 模板
├── .gitignore
├── .claudeignore
├── README.md
├── package.json
├── tsconfig.json
├── next.config.ts
├── postcss.config.mjs
├── tailwind.config.ts
├── docs/
│   └── design-doc-2026-04-30.md        # 本文档
├── data/
│   ├── topics.json                     # 预设话题库
│   └── sessions/
│       └── 2026-04-30T103045_job-interview.json
└── src/
    ├── app/
    │   ├── layout.tsx                  # 全局布局
    │   ├── page.tsx                    # 首页：话题选择
    │   ├── globals.css
    │   ├── settings/
    │   │   └── page.tsx                # API Key 设置页
    │   ├── session/
    │   │   └── [id]/page.tsx           # 单次会话页
    │   └── api/
    │       ├── chat/route.ts           # POST 生成下一句 AI
    │       ├── evaluate/route.ts       # POST 双轨评估
    │       ├── stt/route.ts            # POST 录音 → Whisper
    │       ├── tts/route.ts            # POST 文字 → TTS 流
    │       ├── settings/route.ts       # GET/POST 读写 .env.local
    │       └── session/
    │           ├── route.ts            # GET 列表 / POST 新建
    │           └── [id]/route.ts       # GET 详情 / PATCH 更新
    ├── components/
    │   ├── TopicCard.tsx
    │   ├── ChatPanel.tsx               # 主对话气泡 + 继续按钮
    │   ├── CoachPanel.tsx              # 右侧评估卡片列表
    │   ├── DualInputBar.tsx            # 英文 + 中文双输入框
    │   ├── VoiceRecorder.tsx           # 录音按钮
    │   ├── PlayButton.tsx              # 朗读按钮
    │   └── StatusBadge.tsx             # 评估三档徽标
    └── lib/
        ├── openai.ts                   # gptsapi 客户端单例
        ├── prompts.ts                  # 主对话 + 评估提示词
        ├── storage.ts                  # JSON 文件读写
        ├── settings.ts                 # 读写 .env.local
        └── types.ts                    # 共享类型
```

---

## 五、数据模型

```typescript
// src/lib/types.ts

export type MatchLevel = 'yes' | 'partial' | 'no';

export interface Evaluation {
  matchesIntent: MatchLevel;
  betterExpression: string;
  oralityTips: string;            // 中文综合点评（含偏差/语法/词汇/口语化建议）
}

export interface UserInput {
  english: { text: string };
  intentZh: { text: string };
}

export interface Turn {
  index: number;                  // 从 1 开始
  ai: { text: string };
  user: UserInput;
  evaluation: Evaluation;
  timestamp: string;              // ISO 8601
}

export interface Topic {
  id: string;                     // 'job-interview' / 'travel-airport' ...
  title: string;
  description: string;
  defaultRole: string;            // AI 默认扮演角色
  starterPrompt: string;          // AI 第一句开场白
  difficulty: 'beginner' | 'intermediate' | 'advanced';
}

export interface SessionTopicRef {
  source: 'preset' | 'custom';
  id?: string;                    // preset 时引用 topics.json 中的 id
  title: string;
  description?: string;
}

export type SessionStatus = 'active' | 'finished';

export interface Session {
  id: string;                     // 形如 "2026-04-30T103045_job-interview"
  topic: SessionTopicRef;
  role: string;                   // AI 扮演角色
  createdAt: string;
  updatedAt: string;
  status: SessionStatus;
  turns: Turn[];
  pendingAi?: string;             // 已生成但用户尚未应答的下一句 AI（含首句开场）
}
```

---

## 六、双套提示词设计

### 6.1 主对话提示词（沉浸不纠错）

```ts
export const MAIN_SYSTEM = (role: string, topic: string, description?: string) => `
You are an English conversation partner playing the role of "${role}"
in the scenario: "${topic}".${description ? ` Context: ${description}.` : ''}

Rules:
- Reply in natural spoken English, 1-3 sentences max.
- Always end with a follow-up question to keep the conversation flowing.
- DO NOT correct the user's grammar or vocabulary — that is another assistant's job.
- Stay fully immersed in the role; never break character.
- If the user's English is unclear, paraphrase what you think they meant and ask to confirm.
`.trim();
```

### 6.2 双轨评估提示词（强制 JSON）

```ts
export const EVAL_SYSTEM = `
You are an oral English coach evaluating one turn from a Chinese learner.

Inputs (in user message):
- "topic": conversation scenario
- "aiQuestion": the last AI question
- "english": learner's immediate English answer
- "intentZh": learner's true intent in Chinese

Task:
1. Decide whether the English faithfully expresses the Chinese intent in this context.
2. Suggest a more native, oral expression that matches the Chinese intent.
3. Give a concise Chinese tip (2-4 sentences) covering one or more of:
   semantic gap, grammar issues, vocabulary upgrade, oral naturalness.

Output format (STRICT JSON, no markdown, no extra prose):
{
  "matchesIntent": "yes" | "partial" | "no",
  "betterExpression": "<improved English version>",
  "oralityTips": "<2-4 句中文综合点评>"
}
`.trim();
```

调用时设置 `response_format: { type: 'json_object' }` 与 `temperature: 0.4`。

### 6.3 开场白生成提示词（创建会话时）

```ts
export const OPENING_SYSTEM = (role: string, topic: string, starter?: string) => `
You are about to start a roleplay as "${role}" in the scenario "${topic}".
${starter ? `Use this opening line as a strong starting reference: "${starter}".` : ''}
Greet the learner and ask the first natural English question to kick off.
Keep it under 2 sentences.
`.trim();
```

---

## 七、单轮交互时序（串行节奏）

```mermaid
sequenceDiagram
    actor U as 用户
    participant Main as 主对话面板
    participant Coach as 评估面板
    participant API as 服务端
    participant GPT as gptsapi.net

    Note over Main: 上一轮 AI 已发问并自动 TTS 朗读
    U->>Main: 1. 录音/打字输入英文
    opt 语音输入
        Main->>API: POST /api/stt
        API->>GPT: whisper-1
        GPT-->>API: 转录文本
        API-->>Main: 回填英文输入框
    end
    U->>Main: 2. 录音/打字输入中文意图
    opt 语音输入
        Main->>API: POST /api/stt
        GPT-->>API: 转录文本
        API-->>Main: 回填中文输入框
    end
    U->>Main: 3. 点击「提交本轮」

    Main->>API: POST /api/evaluate
    API->>GPT: 评估提示词
    GPT-->>API: Evaluation JSON
    API-->>Coach: 渲染右侧评估卡片
    Note over Coach: 用户阅读评估

    U->>Main: 4. 点击「继续」
    Main->>API: POST /api/chat（含完整 history）
    API->>GPT: 主对话提示词
    GPT-->>API: AI 下一句
    API-->>Main: 渲染主对话气泡
    Main->>API: PATCH /api/session/[id] 持久化本轮 + pendingAi
    Main->>API: POST /api/tts
    API->>GPT: tts-1 onyx
    GPT-->>Main: audio/mpeg 流
    Main->>U: 自动播放
```

**前端状态机**：

```
waiting_user
  ├─ submitting (POST /api/evaluate)
  │    └─ wait_continue (评估完成、用户读评估)
  │         └─ generating_next (POST /api/chat)
  │              └─ persisting (PATCH /api/session)
  │                   └─ speaking (POST /api/tts + 自动播放)
  │                        └─ waiting_user
  └─ error (任一阶段失败) → 显示「重试本轮」按钮，保留输入
```

---

## 八、API 路由清单

| Method & Path | 入参 | 返回 | 说明 |
|---|---|---|---|
| `GET /api/settings` | - | `{ hasKey: boolean, masked?: string }` | 检查是否已配置 Key |
| `POST /api/settings` | `{ apiKey: string }` | `{ ok: true }` | 写入 `.env.local`，提示重启 dev 服务 |
| `GET /api/session` | - | `Session[]`（精简元数据） | 列表（V2 历史页用，MVP 暂不接 UI） |
| `POST /api/session` | `{ topicId? , customTitle?, customDescription?, role? }` | `Session`（含 `pendingAi`） | 新建会话 + 生成首句开场白 |
| `GET /api/session/[id]` | - | `Session` | 详情 |
| `PATCH /api/session/[id]` | `{ turn?: Turn, status?: 'finished', pendingAi?: string }` | `Session` | 追加轮次 / 关闭 / 更新 pendingAi |
| `POST /api/chat` | `{ topic, role, history: Turn[] }` | `{ aiNext: string }` | 仅生成下一句 AI |
| `POST /api/evaluate` | `{ topic, aiQuestion, english, intentZh }` | `Evaluation` | 双轨评估 |
| `POST /api/stt` | `multipart: { file, lang? }` | `{ text: string }` | Whisper 转录，`lang` 可传 `en`/`zh` 提高准确度 |
| `POST /api/tts` | `{ text, voice? }` | `audio/mpeg` 流 | 默认 `voice=onyx` |

**鉴权与错误**：
- 所有 AI 类 API 在缺少 `GPTS_API_KEY` 时返回 `412 Precondition Failed`，前端跳转 `/settings`
- `/api/stt` 与 `/api/tts` 透传 gptsapi 错误信息

---

## 九、UI 布局

### 9.1 首页 `/`

```
┌──────────────────────────────────────────────────────────────┐
│  双轨制 AI 口语私教                       [设置 ⚙]            │
├──────────────────────────────────────────────────────────────┤
│  开始一次新练习                                               │
│                                                              │
│  ┌─ 预设场景 ─────────────────────────────────────────────┐  │
│  │  [面试·投行]   [出差·机场]   [闲聊·咖啡店]             │  │
│  │  [谈判·客户]   [演讲·开场]   [日常·点餐]               │  │
│  │  [视频·网课]   [汇报·进度]   [初识·自我介绍]           │  │
│  └────────────────────────────────────────────────────────┘  │
│                                                              │
│  ┌─ 自定义话题 ───────────────────────────────────────────┐  │
│  │  场景：[向投资人 pitch AI 产品                       ] │  │
│  │  对方角色（可选）：[ Senior VC Partner               ] │  │
│  │                                          [开始练习]   │  │
│  └────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────┘
```

### 9.2 会话页 `/session/[id]`（宽屏）

```
┌─────────────────────────────────────────────────────────────────────┐
│ ← 返回   话题：Job Interview · 角色：Hiring Manager  第 3 轮  [结束并保存] │
├──────────────────────────────────────┬──────────────────────────────┤
│  主对话（左 70%）                     │  AI 助手评估（右 30%）        │
│  ─────────────────                   │  ──────────────              │
│  ●AI: Welcome! Tell me a bit...  ▶︎    │  第 1 轮 · ✓ 吻合             │
│  ○你: I'm a finance VP...            │   更好表达：                  │
│      意图：我是投行VP且热爱AI...      │   I'm an investment banking…│
│                                      │   点评：'I am' → 'I'm'…       │
│  ●AI: Interesting transition...  ▶︎    │  ──────────                  │
│                                      │  第 2 轮 · △ 部分吻合         │
│  ┌─[本轮输入]────────────────┐        │   更好表达：…                 │
│  │ 英文：[ 🎙 ][              ] │      │   点评：'pivot' 比 'change'…  │
│  │ 中文：[ 🎙 ][              ] │      │  ──────────                  │
│  │            [ 提交本轮 ]    │        │  第 3 轮 · ⏳ 评估中...       │
│  └────────────────────────────┘        │                              │
└──────────────────────────────────────┴──────────────────────────────┘
```

**窄屏（<1024px）**：评估面板折叠为顶部抽屉，点开覆盖全屏。

### 9.3 设置页 `/settings`

```
┌──────────────────────────────────────────────────────────────┐
│  API Key 设置                                                 │
├──────────────────────────────────────────────────────────────┤
│  当前状态：[ 未配置 / 已配置（sk-****1234） ]                 │
│                                                              │
│  GPTS_API_KEY：[ sk-...                              ] [保存]│
│                                                              │
│  说明：                                                      │
│  - 在 https://gptsapi.net 注册并充值后获取 Key               │
│  - 保存后会写入项目根目录 .env.local                         │
│  - 修改后需要 重启 npm run dev 才会生效                      │
└──────────────────────────────────────────────────────────────┘
```

---

## 十、预设话题库（`data/topics.json` 计划 12 个场景）

| id | title | role | difficulty |
|----|-------|------|------------|
| job-interview-banking | Job Interview · Investment Banking | Senior Hiring Manager | intermediate |
| job-interview-tech | Job Interview · AI Product Role | Tech Director | intermediate |
| pitch-vc | Pitching to a VC | Senior VC Partner | advanced |
| client-negotiation | Client Negotiation | Procurement Lead | advanced |
| business-trip-airport | Business Trip · Airport & Hotel | Front Desk Agent | beginner |
| coffee-small-talk | Small Talk at a Coffee Shop | Friendly Stranger | beginner |
| restaurant-order | Restaurant Ordering | Waiter | beginner |
| meeting-status-report | Project Status Report | Team Lead | intermediate |
| networking-event | Networking Event Self-Intro | Industry Peer | intermediate |
| online-class-discussion | Online Class Discussion | Professor | intermediate |
| daily-conversation | Catching Up with a Friend | Old Friend | beginner |
| presentation-opening | Presentation Opening | Audience Q&A | advanced |

每条含 `description`、`starterPrompt`，写入 `data/topics.json`。

---

## 十一、不做事项（YAGNI）

- 用户系统/登录（纯本地、单用户）
- 数据库（JSON 文件够用）
- 多语言界面（中文界面即可）
- 移动端原生 App
- 难度筛选/进步曲线/错误高频词统计（V2）
- 音频文件持久化（仅转录文本入库）
- AI 推荐话题（V2，需要历史上下文）
- 历史会话回顾页（V2）
- 实时流式 STT（MVP 用上传式 Whisper 即可）

---

## 十二、实施计划与切片

| 切片 | 工作内容 | 工作量 | 验收标准 |
|------|----------|--------|----------|
| 0 设计 + 骨架 | 本文档 + Next.js 骨架 + 公共 lib | 0.5 天 | `npm run dev` 启动空白页 |
| 设置页 | `/settings` + `/api/settings` + 路由保护 | 0.5 天 | 配置 Key 后能保存到 `.env.local` |
| A 文本核心 | session/chat/evaluate 三个 API + 双面板 UI + 状态机 | 1.5 天 | 用文字完成一次完整练习并保存 JSON |
| B 语音 | stt/tts API + VoiceRecorder + PlayButton + 自动朗读 | 2 天 | 用麦完成一次完整练习 |
| C 话题库 | topics.json + 首页 + 自定义表单 | 1 天 | 12 个场景一键开始 + 自定义场景能跑通 |
| 收尾 | 响应式抽屉、错误兜底、Lints | 0.5 天 | 窄屏可用、断网可重试、无 lint |

总计约 6 天（按净工时）。

---

## 十三、参考

- gptsapi.net 文档：<https://gptsapi.net>
- OpenAI Audio API：<https://developers.openai.com/api/docs/guides/text-to-speech>
- 个人网站设计文档（同栈参考）：[`个人网站/docs/design-doc0429.md`](../个人网站/docs/design-doc0429.md) 第 148-150 行已提及「双轨制 AI 口语私教系统」

---

> 设计已与用户头脑风暴 5 轮确认，所有关键决策点已锁定。如实施过程中需偏离本文档，需在 PR/提交说明中标注变更点与原因。
