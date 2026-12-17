export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "LifePilot Ai";
export const APP_TAGLINE = "One calm place for code, building, and general assistance.";

export const MODE_IDS = ["general", "code", "build", "cook", "earn", "life", "move"] as const;
export type ModeId = (typeof MODE_IDS)[number];
export type ModeIconName = "sparkles" | "code" | "build" | "chef" | "earn" | "life" | "move" | "wallet" | "compass" | "heart";

export interface ModeDefinition {
  id: ModeId;
  label: string;
  shortLabel: string;
  icon: ModeIconName;
  blurb: string;
  description: string;
  color: string;
  softColor: string;
  greeting: string;
  suggestions: string[];
  disclaimer?: string;
}

export const MODES: Record<ModeId, ModeDefinition> = {
  general: {
    id: "general",
    label: "General",
    shortLabel: "Everyday",
    icon: "sparkles",
    blurb: "Anything on your mind",
    description:
      "A clear, thoughtful assistant for questions, writing, studying, planning, and everyday decisions.",
    color: "#0f766e",
    softColor: "#d9f2ee",
    greeting: "What would you like to figure out today?",
    suggestions: [
      "Help me plan my week so it feels realistic",
      "Explain a complex idea in simple words",
      "Write a polite message I can send to my landlord",
      "I feel overwhelmed — help me break this down",
    ],
  },
  code: {
    id: "code",
    label: "Code",
    shortLabel: "Build",
    icon: "code",
    blurb: "Build, debug, and learn",
    description:
      "Practical coding help — from a first snippet to debugging a tricky production issue.",
    color: "#4f46e5",
    softColor: "#e6e4ff",
    greeting: "What are you building or debugging?",
    suggestions: [
      "Debug this error: Cannot read properties of undefined",
      "Build a REST API in Node.js with tests",
      "Review this function for security issues",
      "Explain React hooks with a small example",
    ],
    disclaimer: "Review and test generated code before using it in production.",
  },
  build: {
    id: "build",
    label: "Build",
    shortLabel: "Build",
    icon: "build",
    blurb: "Create and ship projects",
    description:
      "Help with project setup, deployment, architecture, and turning ideas into working software.",
    color: "#2563eb",
    softColor: "#dbeafe",
    greeting: "What are you building today?",
    suggestions: [
      "How do I deploy a Next.js app to Vercel?",
      "Help me design a database schema",
      "Set up a CI/CD pipeline for my project",
      "Explain how to structure a monorepo",
    ],
    disclaimer: "Always test your build and deployment process before going to production.",
  },
  cook: {
    id: "cook",
    label: "Cook",
    shortLabel: "Cook",
    icon: "chef",
    blurb: "Turn ingredients into meals",
    description:
      "Practical cooking help — recipes, substitutions, food safety, and meal planning.",
    color: "#059669",
    softColor: "#dcfce7",
    greeting: "What would you like to cook today?",
    suggestions: [
      "I have rice, eggs, onion, and spinach. 20 minutes — what can I make?",
      "Give me a healthy breakfast recipe with steps.",
      "How do I cook perfect rice every time?",
      "What's a good vegetarian dinner for two?",
    ],
    disclaimer: "Check for allergies and follow food-safety practices when cooking.",
  },
  earn: {
    id: "earn",
    label: "Earn",
    shortLabel: "Earn",
    icon: "earn",
    blurb: "Income, pricing, and money plans",
    description:
      "Realistic, low-risk earning ideas and money planning — not financial advice.",
    color: "#7c3aed",
    softColor: "#f3e8ff",
    greeting: "What are your earning goals?",
    suggestions: [
      "How can I make extra money from home?",
      "Help me price my freelance services.",
      "What are some low-risk side hustles?",
      "How do I start a small online business?",
    ],
    disclaimer: "I'm not a financial advisor. Verify income ideas with a qualified professional.",
  },
  life: {
    id: "life",
    label: "Life",
    shortLabel: "Life",
    icon: "life",
    blurb: "Routines, plans, and daily calm",
    description:
      "Calm, practical help with routines, travel, errands, habits, and daily decisions.",
    color: "#0891b2",
    softColor: "#cffafe",
    greeting: "What can I help you organize today?",
    suggestions: [
      "Help me plan my week so it feels realistic.",
      "I feel overwhelmed — help me break this down.",
      "Create a simple morning routine.",
      "How do I build better daily habits?",
    ],
    disclaimer: "For mental health concerns, please speak with a qualified professional.",
  },
  move: {
    id: "move",
    label: "Move & Relax",
    shortLabel: "Move",
    icon: "move",
    blurb: "Gentle movement and wind-down",
    description:
      "Careful movement and relaxation routines — not medical or physiotherapy advice.",
    color: "#be185d",
    softColor: "#fce7f3",
    greeting: "How are you feeling physically?",
    suggestions: [
      "A 5-minute stretching routine for desk work.",
      "Gentle breathing exercise for stress relief.",
      "Beginner yoga poses for back pain.",
      "Evening wind-down routine for better sleep.",
    ],
    disclaimer: "I'm not a doctor or physiotherapist. Stop if you feel pain or dizziness.",
  },
};

export const MODE_LIST: ModeDefinition[] = MODE_IDS.map((id) => MODES[id]);

// Modes shown to the user in the Choice of Mode interface.
// Life, Cook, Move (Relax), and Earn are consolidated into General Chat,
// which now detects intent and handles those domains automatically.
export const UI_MODE_IDS = ["general", "code", "build"] as const;
export type UIModeId = (typeof UI_MODE_IDS)[number];
export const UI_MODE_LIST: ModeDefinition[] = UI_MODE_IDS.map((id) => MODES[id]);

export function isModeId(value: string | null | undefined): value is ModeId {
  return !!value && (MODE_IDS as readonly string[]).includes(value);
}

export function getMode(value: string | null | undefined): ModeDefinition {
  return isModeId(value) ? MODES[value] : MODES.general;
}

export const LANGUAGE_OPTIONS = [
  { value: "auto", label: "Auto-detect", description: "Reply in the language I write in" },
  { value: "en", label: "English", description: "Always reply in English" },
  { value: "hi", label: "Hindi", description: "Always reply in Hindi (Devanagari)" },
] as const;

export const LEVEL_OPTIONS = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
] as const;

export const DIET_OPTIONS = [
  "No restrictions",
  "Vegetarian",
  "Vegan",
  "Eggetarian",
  "Gluten-free",
  "Dairy-free",
  "Low-carb",
  "High-protein",
] as const;

export const THEME_OPTIONS = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
] as const;

export const DEMO_PROVIDER = "mock";

export type BuiltinModelId =
  | "gemma:7b"
  | "qwen3:8b"
  | "deepseek-r1:7b"
  | "llama3.2:3b"
  | "nvidia/nemotron-3.5-lightning:free";

/**
 * Selectable model ids include built-ins and dynamically detected local ids
 * (`local:ollama:<name>` / `local:lmstudio:<name>`). The string fallback keeps
 * the selector compatible with any model discovered at runtime.
 */
export type ModelId = BuiltinModelId | (string & {});

export interface ModelDefinition {
  id: BuiltinModelId;
  label: string;
  provider: "ollama" | "openrouter";
  blurb: string;
  color: string;
  softColor: string;
}

export const MODELS: Record<BuiltinModelId, ModelDefinition> = {
  "gemma:7b": {
    id: "gemma:7b",
    label: "Gemma 7B",
    provider: "ollama",
    blurb: "Local, free (Ollama)",
    color: "#0f766e",
    softColor: "#d9f2ee",
  },
  "qwen3:8b": {
    id: "qwen3:8b",
    label: "Qwen3 8B",
    provider: "ollama",
    blurb: "Local, smart (Ollama)",
    color: "#4f46e5",
    softColor: "#e6e4ff",
  },
  "deepseek-r1:7b": {
    id: "deepseek-r1:7b",
    label: "DeepSeek R1 7B",
    provider: "ollama",
    blurb: "Local, reasoning (Ollama)",
    color: "#2563eb",
    softColor: "#dbeafe",
  },
  "llama3.2:3b": {
    id: "llama3.2:3b",
    label: "Llama 3.2 3B",
    provider: "ollama",
    blurb: "Local, lightweight (Ollama)",
    color: "#0891b2",
    softColor: "#cffafe",
  },
  "nvidia/nemotron-3.5-lightning:free": {
    id: "nvidia/nemotron-3.5-lightning:free",
    label: "Nemotron 3.5 Lightning (Free)",
    provider: "openrouter",
    blurb: "Cloud, free (OpenRouter key)",
    color: "#7c3aed",
    softColor: "#f3e8ff",
  },
};

export const MODEL_LIST: ModelDefinition[] = Object.values(MODELS);
export const MODEL_IDS = Object.keys(MODELS) as BuiltinModelId[];

export function isBuiltinModelId(value: string | null | undefined): value is BuiltinModelId {
  return !!value && (Object.keys(MODELS) as readonly string[]).includes(value);
}

/** Backwards-compatible alias used by older callers. */
export function isModelId(value: string | null | undefined): value is BuiltinModelId {
  return isBuiltinModelId(value);
}

export function getModel(value: string | null | undefined): ModelDefinition {
  return isBuiltinModelId(value) ? MODELS[value] : MODELS["gemma:7b"];
}

/** Human-readable label for any model id, including detected local models. */
export function modelLabel(value: string | null | undefined): string {
  if (!value) return MODELS["gemma:7b"].label;
  if (isBuiltinModelId(value)) return MODELS[value].label;
  if (value.startsWith("local:ollama:")) return value.slice("local:ollama:".length);
  if (value.startsWith("local:lmstudio:")) return value.slice("local:lmstudio:".length);
  return value;
}

export const CRISIS_RESOURCES = [
  {
    region: "India",
    lines: ["Tele-MANAS: 14416", "KIRAN: 1800-599-0019"],
  },
  {
    region: "International",
    lines: ["Find a local helpline: findahelpline.com"],
  },
] as const;

export const SUGGESTED_FOLLOW_UPS: Record<ModeId, string[]> = {
  general: ["Can you go deeper?", "Give me a simple action plan", "What should I do first?"],
  code: ["Show me the full code", "Add tests for this", "Explain the trade-offs"],
  build: ["Show me the deployment steps", "How do I scale this?", "What's the best architecture?"],
  cook: ["What can I substitute?", "Give me a shopping list", "How long does it take?"],
  earn: ["How do I start?", "What's the earning potential?", "What are the risks?"],
  life: ["Help me prioritize", "Make it simpler", "What's the first step?"],
  move: ["How often should I do this?", "Any modifications for beginners?", "How long should it take?"],
};
