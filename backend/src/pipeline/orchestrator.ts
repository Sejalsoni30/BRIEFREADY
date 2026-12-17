import { randomUUID } from 'node:crypto';
import type {
  AskBriefReadyRequest,
  AskBriefReadyResponse,
  ProjectBrief,
  ScopeComparisonRequest,
  ScopeComparisonResult,
} from '@briefready/shared';
import type { LlmClient } from '../llm/geminiClient.js';
import { AppError } from '../middleware/errorHandler.js';
import type { BriefPipelineService, StageProgressCallback } from './types.js';
import { runStage1Understanding } from './stages/stage1Understanding.js';
import { runStage2Requirements } from './stages/stage2Requirements.js';
import { runStage8Deliverables } from './stages/stage8Deliverables.js';
import { runStage9OverviewSynthesis } from './stages/stage9Synthesis.js';
import { validateBriefEvidence } from './validation/evidenceValidator.js';

export class ModularBriefPipeline implements BriefPipelineService {
  constructor(private readonly llm: LlmClient) {}

  async analyzeRequest(
    requestText: string,
    onProgress?: StageProgressCallback
  ): Promise<ProjectBrief> {
    const emit = (
      stageNumber: number,
      stageName: string,
      status: 'pending' | 'running' | 'completed' | 'failed',
      durationMs?: number
    ) => {
      onProgress?.({ stageNumber, stageName, status, durationMs });
    };

    // Stage 1: Request Understanding
    emit(1, 'Request Understanding', 'running');
    const t1 = Date.now();
    const understanding = await runStage1Understanding(this.llm, requestText);
    emit(1, 'Request Understanding', 'completed', Date.now() - t1);

    // Stage 2: Requirement Extraction
    emit(2, 'Requirement Extraction', 'running');
    const t2 = Date.now();
    const reqOutput = await runStage2Requirements(this.llm, requestText, understanding);
    emit(2, 'Requirement Extraction', 'completed', Date.now() - t2);

    // Stage 8: Deliverables & Acceptance Criteria
    emit(8, 'Deliverables & Acceptance Criteria', 'running');
    const t8 = Date.now();
    const deliverablesOutput = await runStage8Deliverables(
      this.llm,
      requestText,
      reqOutput.requirements,
      []
    );
    emit(8, 'Deliverables & Acceptance Criteria', 'completed', Date.now() - t8);

    // Evidence Validation Gate
    const validated = validateBriefEvidence({
      originalRequest: requestText,
      requirements: reqOutput.requirements,
      contradictions: [],
      deliverables: deliverablesOutput.deliverables,
    });

    // Stage 9: Final Brief Synthesis
    emit(9, 'Final Brief Synthesis', 'running');
    const t9 = Date.now();
    const overview = await runStage9OverviewSynthesis(
      this.llm,
      understanding,
      validated.requirements,
      [],
      [],
      validated.contradictions
    );
    emit(9, 'Final Brief Synthesis', 'completed', Date.now() - t9);

    const confirmedCount = validated.requirements.filter(
      (r) => r.evidenceStatus === 'confirmed'
    ).length;
    const unverifiedCount = validated.requirements.length - confirmedCount;

    return {
      id: randomUUID(),
      createdAt: new Date().toISOString(),
      originalRequest: requestText,
      understanding,
      overview,
      requirements: validated.requirements,
      ambiguities: [],
      missingDecisions: [],
      contradictions: validated.contradictions,
      dependencies: [],
      unresolvedScopeDecisions: [],
      deliverables: validated.deliverables,
      clientQuestions: [],
      scopeRisks: [],
      clarityOverview: {
        totalConfirmedRequirements: confirmedCount,
        totalInferredOrUnverified: unverifiedCount,
        ambiguitiesDetected: 0,
        missingDecisionsCount: 0,
        contradictionsFound: validated.contradictions.length,
        questionsRequiringAnswers: 0,
        clarityScore: confirmedCount > 0 ? 75 : 35,
        scoreMethodology:
          'Heuristic index based on confirmed requirements vs. open gaps. Never a probability of project success.',
      },
      validationReport: validated.validationReport,
    };
  }

  async askBriefReady(_input: AskBriefReadyRequest): Promise<AskBriefReadyResponse> {
    throw new AppError(501, 'Ask BriefReady will be enabled in Phase 9.', 'NOT_IMPLEMENTED');
  }

  async compareScopes(_input: ScopeComparisonRequest): Promise<ScopeComparisonResult> {
    throw new AppError(501, 'Scope comparison will be enabled in Phase 9.', 'NOT_IMPLEMENTED');
  }
}
