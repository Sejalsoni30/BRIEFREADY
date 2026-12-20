import {
  AskBriefReadyResponseSchema,
  type AskBriefReadyRequest,
  type AskBriefReadyResponse,
} from '@briefready/shared';
import type { LlmClient } from '../../llm/geminiClient.js';

export async function runAskBriefReady(
  llm: LlmClient,
  input: AskBriefReadyRequest
): Promise<AskBriefReadyResponse> {
  return llm.generateStructuredJson({
    stageName: 'Ask BriefReady',
    schema: AskBriefReadyResponseSchema,
    systemInstruction: `You are Ask BriefReady, a grounded project intelligence assistant.
Answer the user's question about the analyzed project brief.
CRITICAL RULES:
- Base your answer strictly on the provided brief and original request.
- If the requested information is not present in the brief or original request, explicitly state: "This information is not available in the brief." Do NOT guess or invent details.
- Explicitly separate direct evidence ("evidenceQuotes": exact quotes from originalRequest) from analytical reasoning ("inferences": clearly marked interpretations or risk assessments).
- Never invent unrequested client commitments.
Return JSON: { "answer": "...", "evidenceQuotes": [...], "inferences": [...] }.`,
    prompt: `User Question: ${input.question}

Original Request:
"""
${input.brief.originalRequest}
"""

Analyzed Brief Summary:
- Confirmed Requirements: ${JSON.stringify(input.brief.requirements)}
- Ambiguities: ${JSON.stringify(input.brief.ambiguities)}
- Missing Decisions: ${JSON.stringify(input.brief.missingDecisions)}
- Contradictions: ${JSON.stringify(input.brief.contradictions)}
- Scope Risks: ${JSON.stringify(input.brief.scopeRisks)}`,
  });
}
