import { RequestUnderstandingSchema, type RequestUnderstanding } from '@briefready/shared';
import type { LlmClient } from '../../llm/geminiClient.js';

export async function runStage1Understanding(
  llm: LlmClient,
  originalRequest: string
): Promise<RequestUnderstanding> {
  return llm.generateStructuredJson({
    stageName: 'Stage 1: Request Understanding',
    schema: RequestUnderstandingSchema,
    systemInstruction: `You are the Request Understanding Engine for BriefReady.
Analyze the raw client request and extract a structured project understanding object.
Rules:
- Never invent features or constraints that are not mentioned.
- Return JSON with keys: projectCategory, businessDomain, primaryObjective, intendedUsers, mentionedFeatures, constraints, technicalTerminology.`,
    prompt: `Analyze this client project request:\n\n"""\n${originalRequest}\n"""`,
  });
}
