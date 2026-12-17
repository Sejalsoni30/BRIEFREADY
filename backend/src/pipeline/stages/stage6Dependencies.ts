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
Also list unresolvedScopeDecisions as an array of strings.
Every dependency object MUST include: id, sourceRequirement, dependentComponent, dependencyType, rationale, unresolvedScopeDecision (optional).
Return JSON: { "dependencies": [{ "id": "DEP-1", "sourceRequirement": "...", "dependentComponent": "...", "dependencyType": "explicit", "rationale": "..." }], "unresolvedScopeDecisions": ["..."] }.`,
    prompt: `Extracted Requirements: ${JSON.stringify(requirements)}

Original Client Request:
"""
${originalRequest}
"""`,
  });
}
