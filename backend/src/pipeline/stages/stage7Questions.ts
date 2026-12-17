import {
  ClientQuestionsOutputSchema,
  type AmbiguityItem,
  type ClientQuestionsOutput,
  type ContradictionItem,
  type MissingDecision,
} from '@briefready/shared';
import type { LlmClient } from '../../llm/geminiClient.js';

export async function runStage7Questions(
  llm: LlmClient,
  originalRequest: string,
  ambiguities: AmbiguityItem[],
  missingDecisions: MissingDecision[],
  contradictions: ContradictionItem[]
): Promise<ClientQuestionsOutput> {
  return llm.generateStructuredJson({
    stageName: 'Stage 7: Client Question Generation',
    schema: ClientQuestionsOutputSchema,
    systemInstruction: `You are the Client Question Generation Engine for BriefReady.
Generate clear, non-repetitive, non-technical questions for the client to resolve open gaps.
Rules:
- Prioritize: "critical_blocker", "important_scope", "timeline_budget", "optional_enhancement".
- NEVER ask questions whose answers are already explicitly present in the original request.
- Merge overlapping questions from ambiguities, missing decisions, and contradictions.
- Use IDs Q-1, Q-2, etc.
Return JSON: { "questions": [...] }.`,
    prompt: `Ambiguities: ${JSON.stringify(ambiguities)}
Missing Decisions: ${JSON.stringify(missingDecisions)}
Contradictions: ${JSON.stringify(contradictions)}

Original Client Request:
"""
${originalRequest}
"""`,
  });
}
