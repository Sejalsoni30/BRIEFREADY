import {
  RequirementExtractionOutputSchema,
  type RequestUnderstanding,
  type RequirementExtractionOutput,
} from '@briefready/shared';
import type { LlmClient } from '../../llm/geminiClient.js';

export async function runStage2Requirements(
  llm: LlmClient,
  originalRequest: string,
  understanding: RequestUnderstanding
): Promise<RequirementExtractionOutput> {
  return llm.generateStructuredJson({
    stageName: 'Stage 2: Requirement Extraction',
    schema: RequirementExtractionOutputSchema,
    systemInstruction: `You are the Requirement Extraction Engine for BriefReady.
Extract individual requirements from the client's request.
CRITICAL EVIDENCE RULES:
1. Every requirement MUST include an exact verbatim substring from the original request in "supportingQuote".
2. Only classify evidenceStatus as "confirmed" if the requirement is explicitly stated in the quote. If it is implied, mark it "inferred".
3. Allowed categories: "functional", "non_functional", "business", "design", "technical", "constraint".
4. Allowed evidenceStatus: "confirmed", "inferred", "unsupported", "needs_review".
5. Every item MUST include: id, description, supportingQuote, category, evidenceStatus.
Return JSON: { "requirements": [{ "id": "REQ-1", "description": "...", "supportingQuote": "exact quote from request", "category": "functional", "evidenceStatus": "confirmed" }] }.`,
    prompt: `Project Understanding: ${JSON.stringify(understanding)}

Original Client Request:
"""
${originalRequest}
"""`,
  });
}
