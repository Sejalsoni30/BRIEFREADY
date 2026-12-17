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
    maxRetries = 2,
  }: StructuredPromptInput<T>): Promise<T> {
    const ai = this.getClient();
    let lastError = 'Unknown model response error';
    let currentPrompt = prompt;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model: env.GEMINI_MODEL,
          contents: currentPrompt,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            temperature: 0.15,
          },
        });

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
      }

      currentPrompt = `${prompt}\n\nPREVIOUS OUTPUT FAILED VALIDATION (${stageName}): ${lastError}\nReturn ONLY valid JSON matching the required schema.`;
    }

    throw new AppError(
      502,
      `Stage "${stageName}" failed structured JSON validation after retries: ${lastError}`,
      'LLM_VALIDATION_FAILED'
    );
  }
}
