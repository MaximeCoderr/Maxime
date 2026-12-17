import type { ModeId } from "@/lib/constants";

export type MessageRole = "user" | "assistant" | "system";
export type MessageStatus = "complete" | "streaming" | "error" | "stopped";
export type FeedbackRating = 1 | -1;

export interface UploadedImage {
  id: string;
  url: string;
  mimeType: string;
  width: number | null;
  height: number | null;
  name?: string;
}

export interface ChatAttachment {
  id: string;
  mimeType: string;
  width?: number | null;
  height?: number | null;
  url: string;
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  mode: ModeId;
  status: MessageStatus;
  isDeep: boolean;
  createdAt: string;
  attachments: ChatAttachment[];
  feedback?: FeedbackRating | null;
  provider?: string | null;
  model?: string | null;
}

export interface ConversationSummary {
  id: string;
  title: string;
  mode: ModeId;
  preview: string;
  createdAt: string;
  updatedAt: string;
  lastMessageAt: string;
}

export interface ConversationDetail extends ConversationSummary {
  messages: ChatMessage[];
}

export interface UserProfileData {
  displayName: string;
  language: "auto" | "en" | "hi";
  skillLevel: "beginner" | "intermediate" | "advanced";
  diet: string;
  fitnessLevel: "beginner" | "intermediate" | "advanced";
  goals: string;
  customInstructions: string;
  theme: "system" | "light" | "dark";
  voiceEnabled: boolean;
  onboardingComplete: boolean;
}

export interface UsageSummary {
  messagesToday: number;
  messagesThisMonth: number;
  inputTokens: number;
  outputTokens: number;
  estimatedCostUsd: number;
  dailyLimit: number;
  minuteLimit: number;
}

export interface ChatRequest {
  conversationId?: string;
  message: string;
  mode: ModeId;
  deep?: boolean;
  imageId?: string;
}

export type StreamEvent =
  | {
      type: "meta";
      conversationId: string;
      conversationTitle: string;
      userMessageId: string;
      assistantMessageId: string;
      provider: string;
      model: string;
      demo: boolean;
      mode: ModeId;
      routedMode?: ModeId;
      warning?: string;
    }
  | { type: "delta"; text: string }
  | {
      type: "done";
      usage?: { inputTokens?: number; outputTokens?: number };
      status?: MessageStatus;
    }
  | { type: "error"; message: string };

export interface ApiError {
  error: string;
  code?: string;
}

export interface SessionUser {
  id: string;
  email: string | null;
  name: string | null;
  imageUrl: string | null;
}
