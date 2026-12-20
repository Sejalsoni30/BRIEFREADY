import { GoogleGenAI } from '@google/genai';
import type { ZodType, ZodTypeDef } from 'zod';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

export interface StructuredPromptInput<T> {
  stageName: string;
  systemInstruction: string;
  prompt: string;
  schema: ZodType<T, ZodTypeDef, unknown>;
  maxRetries?: number;
  timeoutMs?: number;
}

export interface LlmClient {
  isConfigured(): boolean;
  generateStructuredJson<T>(input: StructuredPromptInput<T>): Promise<T>;
}

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenceMatch ? fenceMatch[1].trim() : trimmed;
}

export class GeminiLlmClient implements LlmClient {
  private client: GoogleGenAI | null = null;

  private getClient(): GoogleGenAI {
    if (!this.isConfigured()) {
      throw new AppError(
        503,
        'GEMINI_API_KEY is not configured. Add a valid key to .env to run live LLM analysis.',
        'LLM_NOT_CONFIGURED'
      );
    }
    if (!this.client) {
      this.client = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
    }
    return this.client;
  }

  isConfigured(): boolean {
    return Boolean(
      env.GEMINI_API_KEY && env.GEMINI_API_KEY !== 'your_gemini_api_key_here'
    );
  }

  async generateStructuredJson<T>({
    stageName,
    systemInstruction,
    prompt,
    schema,
    maxRetries = 3,
    timeoutMs = 30000,
  }: StructuredPromptInput<T>): Promise<T> {
    const ai = this.getClient();
    const fallbackModels = Array.from(
      new Set([
        env.GEMINI_MODEL,
        'gemini-2.5-flash-lite',
        'gemini-3.1-flash-lite',
        'gemini-3.5-flash',
      ])
    );

    let lastError = 'Unknown model response error';
    let currentPrompt = prompt;
    let modelIdx = 0;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const modelToUse = fallbackModels[Math.min(modelIdx, fallbackModels.length - 1)];
      try {
        const timeoutPromise = new Promise<never>((_, reject) => {
          setTimeout(
            () => reject(new Error(`Stage "${stageName}" timed out after ${timeoutMs}ms`)),
            timeoutMs
          );
        });

        const response = await Promise.race([
          ai.models.generateContent({
            model: modelToUse,
            contents: currentPrompt,
            config: {
              systemInstruction,
              responseMimeType: 'application/json',
              temperature: 0.15,
            },
          }),
          timeoutPromise,
        ]);

        const text = response.text;
        if (!text) {
          throw new Error('Empty response from Gemini model.');
        }

        const parsedJson: unknown = JSON.parse(extractJsonText(text));
        const validated = schema.safeParse(parsedJson);

        if (validated.success) {
          return validated.data;
        }

        lastError = validated.error.issues
          .map((i) => `${i.path.join('.')}: ${i.message}`)
          .join('; ');
      } catch (err: unknown) {
        lastError = err instanceof Error ? err.message : 'Invalid JSON output';
        const isTransient =
          lastError.includes('503') ||
          lastError.includes('429') ||
          lastError.includes('404') ||
          lastError.includes('UNAVAILABLE') ||
          lastError.includes('RESOURCE_EXHAUSTED');
        if (isTransient && attempt < maxRetries) {
          modelIdx++;
          await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
          continue;
        }
      }

      currentPrompt = `${prompt}\n\nPREVIOUS OUTPUT FAILED VALIDATION (${stageName}): ${lastError}\nReturn ONLY valid JSON matching the required schema.`;
    }

    const friendlyError = (() => {
      if (lastError.includes('429') || lastError.includes('RESOURCE_EXHAUSTED')) {
        return `AI rate limit reached while running "${stageName}". Please wait a minute and retry.`;
      }
      if (lastError.toLowerCase().includes('timed out')) {
        return `Stage "${stageName}" timed out waiting for the AI model. Please retry in a moment.`;
      }
      if (lastError.includes('503') || lastError.includes('UNAVAILABLE')) {
        return `The AI model is temporarily busy while running "${stageName}". Please retry in a few seconds.`;
      }
      return `Stage "${stageName}" could not return valid structured output after retries. Please retry.`;
    })();

    throw new AppError(502, friendlyError, 'LLM_VALIDATION_FAILED');
  }
}
