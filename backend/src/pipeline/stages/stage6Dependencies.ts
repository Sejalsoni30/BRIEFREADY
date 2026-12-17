import {
  DependencyAnalysisOutputSchema,
  type DependencyAnalysisOutput,
  type ExtractedRequirement,
} from '@briefready/shared';
import type { LlmClient } from '../../llm/geminiClient.js';

export async function runStage6Dependencies(
  llm: LlmClient,
  originalRequest: string,
  requirements: ExtractedRequirement[]
): Promise<DependencyAnalysisOutput> {
  return llm.generateStructuredJson({
    stageName: 'Stage 6: Dependency & Scope Intelligence',
    schema: DependencyAnalysisOutputSchema,
    systemInstruction: `You are the Dependency and Scope Intelligence Engine for BriefReady.
Analyze relationships between extracted requirements and implied technical/workflow dependencies.
Distinguish dependencyType strictly:
- "explicit": directly required by the stated feature (e.g., Stripe checkout -> payment webhook/merchant account).
- "potential": likely needed depending on scope decisions (e.g., product management -> admin auth & roles).
- "optional_recommendation": helpful best-practice addition (e.g., user accounts -> password reset flow).
Also list unresolvedScopeDecisions.
Use IDs DEP-1, DEP-2, etc.
Return JSON: { "dependencies": [...], "unresolvedScopeDecisions": [...] }.`,
    prompt: `Extracted Requirements: ${JSON.stringify(requirements)}

Original Client Request:
"""
${originalRequest}
"""`,
  });
}
