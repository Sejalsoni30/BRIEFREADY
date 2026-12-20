import {
  ContradictionAnalysisOutputSchema,
  type ContradictionAnalysisOutput,
  type ExtractedRequirement,
} from '@briefready/shared';
import type { LlmClient } from '../../llm/geminiClient.js';

export async function runStage5Contradictions(
  llm: LlmClient,
  originalRequest: string,
  requirements: ExtractedRequirement[]
): Promise<ContradictionAnalysisOutput> {
  return llm.generateStructuredJson({
    stageName: 'Stage 5: Contradiction Detection',
    schema: ContradictionAnalysisOutputSchema,
    systemInstruction: `You are the Contradiction Detection Engine for BriefReady.
Identify conflicting or mutually incompatible requirements in the client request.
CRITICAL RULES:
- Do NOT invent a contradiction unless the original wording provides direct evidence.
- "sourceQuotes" MUST contain at least two exact verbatim quotes from the original request.
- "conflictingStatements" must be a 2-element tuple summarizing the two conflicting claims.
- Set severity to "direct_conflict" or "potential_conflict".
- If no contradictions exist, return { "contradictions": [] }.
- Every item MUST include: id, conflictingStatements (2-element array), sourceQuotes (at least 2 exact verbatim quotes), whyConflict, clarificationNeeded, severity.
Return JSON: { "contradictions": [{ "id": "CON-1", "conflictingStatements": ["...", "..."], "sourceQuotes": ["exact quote 1", "exact quote 2"], "whyConflict": "...", "clarificationNeeded": "...", "severity": "direct_conflict" }] }.`,
    prompt: `Extracted Requirements: ${JSON.stringify(requirements)}

Original Client Request:
"""
${originalRequest}
"""`,
  });
}
