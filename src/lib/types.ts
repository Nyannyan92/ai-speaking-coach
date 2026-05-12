export type MatchLevel = 'yes' | 'partial' | 'no';

export interface Evaluation {
  matchesIntent: MatchLevel;
  betterExpression: string;
  oralityTips: string;
}

export interface UserInput {
  english: { text: string };
  intentZh: { text: string };
}

export interface Turn {
  index: number;
  ai: { text: string };
  user: UserInput;
  evaluation: Evaluation;
  timestamp: string;
}

export interface Topic {
  id: string;
  title: string;
  description: string;
  defaultRole: string;
  starterPrompt: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
}

export interface SessionTopicRef {
  source: 'preset' | 'custom';
  id?: string;
  title: string;
  description?: string;
}

export type SessionStatus = 'active' | 'finished';

export interface Session {
  id: string;
  topic: SessionTopicRef;
  role: string;
  createdAt: string;
  updatedAt: string;
  status: SessionStatus;
  turns: Turn[];
  pendingAi?: string;
}

export interface SessionSummary {
  id: string;
  topicTitle: string;
  role: string;
  status: SessionStatus;
  createdAt: string;
  updatedAt: string;
  turnsCount: number;
}
