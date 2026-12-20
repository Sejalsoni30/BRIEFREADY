import {
  ScopeComparisonResultSchema,
  type ScopeComparisonRequest,
  type ScopeComparisonResult,
} from '@briefready/shared';
import type { LlmClient } from '../../llm/geminiClient.js';

export async function runScopeComparison(
  llm: LlmClient,
  input: ScopeComparisonRequest
): Promise<ScopeComparisonResult> {
  return llm.generateStructuredJson({
    stageName: 'Scope Change Comparison',
    schema: ScopeComparisonResultSchema,
    systemInstruction: `You are the Scope Change Comparison Engine for BriefReady.
Compare the ORIGINAL client request against the UPDATED client request.
Rules:
- Only report genuine differences between the two provided texts.
- Never invent or guess missing numbers, budgets, currencies, or dates if text appears malformed or omitted; flag them as ambiguous instead.
- Identify newRequirements, removedRequirements, modifiedRequirements ({ before, after, impactNote }), newAmbiguities, and potentialScopeImpact.
Return JSON matching the schema.`,
    prompt: `ORIGINAL REQUEST:
"""
${input.originalRequest}
"""

UPDATED REQUEST:
"""
${input.updatedRequest}
"""`,
  });
}
