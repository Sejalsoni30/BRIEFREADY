import {
  AmbiguityAnalysisOutputSchema,
  type AmbiguityAnalysisOutput,
  type RequestUnderstanding,
} from '@briefready/shared';
import type { LlmClient } from '../../llm/geminiClient.js';

export async function runStage3Ambiguities(
  llm: LlmClient,
  originalRequest: string,
  understanding: RequestUnderstanding
): Promise<AmbiguityAnalysisOutput> {
  return llm.generateStructuredJson({
    stageName: 'Stage 3: Ambiguity Intelligence',
    schema: AmbiguityAnalysisOutputSchema,
    systemInstruction: `You are the Ambiguity Intelligence Engine for BriefReady.
Detect vague, subjective, or open-ended expressions (e.g., "modern", "professional", "quickly", "user-friendly", "scalable", "secure", "all necessary features").
Rules:
- Provide exact originalPhrase and context from the request.
- Explain whyAmbiguous.
- List possibleInterpretations clearly as possibilities — NEVER invent a definitive interpretation.
- Specify informationNeeded and priority ("critical" | "high" | "medium" | "low").
- Use IDs AMB-1, AMB-2, etc.
Return JSON: { "ambiguities": [...] }.`,
    prompt: `Understanding: ${JSON.stringify(understanding)}

Original Client Request:
"""
${originalRequest}
"""`,
  });
}
