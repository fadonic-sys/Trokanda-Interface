import OpenAI from "openai";
import { z } from "zod";
import { TROKANDA_SYSTEM_PROMPT, FAQ_RESPONSES } from "./knowledge-base";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

const chatMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(2000),
});

export const chatRequestSchema = z.object({
  messages: z.array(chatMessageSchema).min(1).max(20),
});

export type ChatMessage = z.infer<typeof chatMessageSchema>;

const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT = 10;
const RATE_WINDOW_MS = 60000;

function checkRateLimit(identifier: string): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(identifier);
  
  if (!record || now > record.resetTime) {
    rateLimitMap.set(identifier, { count: 1, resetTime: now + RATE_WINDOW_MS });
    return true;
  }
  
  if (record.count >= RATE_LIMIT) {
    return false;
  }
  
  record.count++;
  return true;
}

export function validateChatRequest(body: unknown): { success: true; data: { messages: ChatMessage[] } } | { success: false; error: string } {
  const result = chatRequestSchema.safeParse(body);
  if (!result.success) {
    return { success: false, error: result.error.errors.map(e => e.message).join(", ") };
  }
  return { success: true, data: result.data };
}

function checkForQuickAnswer(message: string): string | null {
  const lowerMessage = message.toLowerCase();
  
  for (const [keyword, response] of Object.entries(FAQ_RESPONSES)) {
    if (lowerMessage.includes(keyword)) {
      return response;
    }
  }
  
  return null;
}

export async function handleSupportChat(
  messages: ChatMessage[],
  userId?: string
): Promise<string> {
  const identifier = userId || "anonymous";
  
  if (!checkRateLimit(identifier)) {
    return "Vous avez atteint la limite de messages. Veuillez patienter une minute avant de réessayer.";
  }
  
  if (messages.length === 1) {
    const quickAnswer = checkForQuickAnswer(messages[0].content);
    if (quickAnswer) {
      return quickAnswer;
    }
  }
  
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: TROKANDA_SYSTEM_PROMPT },
        ...messages.map(m => ({ role: m.role as "user" | "assistant", content: m.content }))
      ],
      max_completion_tokens: 500,
      temperature: 0.7,
    });
    
    return response.choices[0]?.message?.content || "Désolé, je n'ai pas pu générer une réponse. Veuillez réessayer.";
  } catch (error) {
    console.error("[support-chat] OpenAI error:", error);
    return "Une erreur s'est produite. Veuillez réessayer ou contacter notre support à support@trokanda.com";
  }
}
