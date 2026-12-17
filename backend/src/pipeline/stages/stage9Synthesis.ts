import { z } from 'zod';
import type {
  AmbiguityItem,
  ContradictionItem,
  ExtractedRequirement,
  MissingDecision,
  RequestUnderstanding,
} from '@briefready/shared';
import type { LlmClient } from '../../llm/geminiClient.js';

const OverviewSynthesisSchema = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),
  objectives: z.array(z.string()).min(1),
});

export type OverviewSynthesis = z.infer<typeof OverviewSynthesisSchema>;

export async function runStage9OverviewSynthesis(
  llm: LlmClient,
  understanding: RequestUnderstanding,
  requirements: ExtractedRequirement[],
  ambiguities: AmbiguityItem[],
  missingDecisions: MissingDecision[],
  contradictions: ContradictionItem[]
): Promise<OverviewSynthesis> {
  return llm.generateStructuredJson({
    stageName: 'Stage 9: Final Brief Synthesis',
    schema: OverviewSynthesisSchema,
    systemInstruction: `You are the Final Brief Synthesis Engine for BriefReady.
Create a concise, executive-ready project overview (title, summary, objectives) grounded strictly in the validated understanding and confirmed requirements.
Clearly note key open gaps without inventing client commitments.
Return JSON: { "title": "...", "summary": "...", "objectives": ["..."] }.`,
    prompt: `Understanding: ${JSON.stringify(understanding)}
Confirmed/Extracted Requirements: ${JSON.stringify(requirements)}
Ambiguities Count: ${ambiguities.length}
Missing Decisions Count: ${missingDecisions.length}
Contradictions Count: ${contradictions.length}`,
  });
}
