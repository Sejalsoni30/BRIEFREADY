import {
  MissingInformationOutputSchema,
  type MissingInformationOutput,
  type RequestUnderstanding,
} from '@briefready/shared';
import type { LlmClient } from '../../llm/geminiClient.js';

export async function runStage4MissingInfo(
  llm: LlmClient,
  originalRequest: string,
  understanding: RequestUnderstanding
): Promise<MissingInformationOutput> {
  return llm.generateStructuredJson({
    stageName: 'Stage 4: Missing Information Detection',
    schema: MissingInformationOutputSchema,
    systemInstruction: `You are the Missing Information Detection Engine for BriefReady.
Evaluate whether key project decisions were specified across relevant dimensions:
"pages_or_screens", "features_and_workflows", "target_audience", "design_references", "content_ownership", "technology_constraints", "authentication", "third_party_services", "budget", "timeline", "deployment", "maintenance", "acceptance_criteria", "other".
Rules:
- Only flag dimensions that are genuinely missing AND relevant to this specific project.
- Do NOT treat every category as mandatory for every project.
- Always explicitly check "budget" and "timeline" — if no budget/cost range or no deadline/launch timeframe is stated in the request, include them with isApplicableToProject: true.
- Use lowercase priority: "critical" | "high" | "medium" | "low".
- Every item MUST include: id, dimension, missingDecision, whyItMatters, impactIfUnresolved, recommendedQuestion, priority, isApplicableToProject.
Return JSON: { "missingDecisions": [{ "id": "MIS-1", "dimension": "budget", "missingDecision": "...", "whyItMatters": "...", "impactIfUnresolved": "...", "recommendedQuestion": "...", "priority": "critical", "isApplicableToProject": true }] }.`,
    prompt: `Understanding: ${JSON.stringify(understanding)}

Original Client Request:
"""
${originalRequest}
"""`,
  });
}
