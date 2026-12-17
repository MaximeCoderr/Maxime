import { z } from "zod";
import { MODE_IDS } from "@/lib/constants";

const maxInputChars = Number(process.env.MAX_INPUT_CHARS || 8000);

export const modeSchema = z.enum(MODE_IDS);

// Accept built-in IDs and dynamic local IDs like "local:ollama:gemma:7b".
const modelSchema = z.string().trim().min(1).max(200);

export const chatRequestSchema = z.object({
  conversationId: z.uuid().optional(),
  message: z
    .string()
    .trim()
    .min(1, "Write a message first.")
    .max(maxInputChars, `Keep your message under ${maxInputChars.toLocaleString()} characters.`),
  mode: modeSchema,
  deep: z.boolean().optional(),
  imageId: z.uuid().optional(),
  model: modelSchema.optional(),
});

export const conversationCreateSchema = z.object({
  mode: modeSchema.default("general"),
  title: z.string().trim().max(120).optional(),
});

export const conversationPatchSchema = z
  .object({
    title: z.string().trim().min(1).max(120).optional(),
    mode: modeSchema.optional(),
    isArchived: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Nothing to update.",
  });

export const feedbackSchema = z.object({
  messageId: z.uuid(),
  rating: z.union([z.literal(1), z.literal(-1)]),
  reason: z.string().trim().max(600).optional(),
});

export const languageSchema = z.enum(["auto", "en", "hi"]);
export const levelSchema = z.enum(["beginner", "intermediate", "advanced"]);
export const themeSchema = z.enum(["system", "light", "dark"]);

export const profileSchema = z.object({
  displayName: z.string().trim().max(60).optional(),
  language: languageSchema.optional(),
  skillLevel: levelSchema.optional(),
  diet: z.string().trim().max(160).optional(),
  fitnessLevel: levelSchema.optional(),
  goals: z.string().trim().max(800).optional(),
  customInstructions: z.string().trim().max(1200).optional(),
  theme: themeSchema.optional(),
  voiceEnabled: z.boolean().optional(),
  onboardingComplete: z.boolean().optional(),
});

export const accountDeleteSchema = z.object({
  confirmation: z.literal("DELETE"),
});

export const updateTitleSchema = z.object({
  title: z.string().trim().min(1).max(120),
});

export type ChatRequestInput = z.infer<typeof chatRequestSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
