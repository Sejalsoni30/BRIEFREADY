import {
  DeliverablesOutputSchema,
  type ExtractedRequirement,
  type DeliverablesOutput,
} from '@briefready/shared';
import type { LlmClient } from '../../llm/geminiClient.js';

export async function runStage8Deliverables(
  llm: LlmClient,
  originalRequest: string,
  requirements: ExtractedRequirement[],
  unresolvedScopeDecisions: string[]
): Promise<DeliverablesOutput> {
  return llm.generateStructuredJson({
    stageName: 'Stage 8: Deliverables & Acceptance Criteria',
    schema: DeliverablesOutputSchema,
    systemInstruction: `You are the Deliverables and Acceptance Criteria Engine for BriefReady.
Generate a structured deliverables checklist separated into:
- "confirmed": directly supported by an explicit client requirement (include supportingQuote).
- "proposed": helpful AI-suggested deliverables (NEVER mark as confirmed).
- "unresolved": blocked by missing decisions or contradictions.

For each deliverable, propose testable acceptance criteria with "isProposed": true (unless explicitly stated by client) and "approved": false.
Every deliverable MUST include: id, title, description, classification, supportingQuote (optional), acceptanceCriteria (array of { id, criterion, isProposed, approved }).
Return JSON: { "deliverables": [{ "id": "DEL-1", "title": "...", "description": "...", "classification": "confirmed", "supportingQuote": "...", "acceptanceCriteria": [{ "id": "AC-1", "criterion": "...", "isProposed": true, "approved": false }] }] }.`,
    prompt: `Requirements: ${JSON.stringify(requirements)}
Unresolved Scope Decisions: ${JSON.stringify(unresolvedScopeDecisions)}

Original Client Request:
"""
${originalRequest}
"""`,
  });
}
