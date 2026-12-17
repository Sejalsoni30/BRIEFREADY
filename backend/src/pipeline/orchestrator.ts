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
import { runStage3Ambiguities } from './stages/stage3Ambiguities.js';
import { runStage4MissingInfo } from './stages/stage4MissingInfo.js';
import { runStage5Contradictions } from './stages/stage5Contradictions.js';
import { runStage6Dependencies } from './stages/stage6Dependencies.js';
import { runStage8Deliverables } from './stages/stage8Deliverables.js';
import { runStage9OverviewSynthesis } from './stages/stage9Synthesis.js';
import { validateBriefEvidence } from './validation/evidenceValidator.js';
import { buildScopeRiskRadar, computeScopeClarity } from './intelligence/scopeRiskRadar.js';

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

    // Parallel Fan-Out: Stages 2, 3, 4
    emit(2, 'Requirement Extraction', 'running');
    emit(3, 'Ambiguity Intelligence', 'running');
    emit(4, 'Missing Information Detection', 'running');
    const tParallel1 = Date.now();

    const [reqOutput, ambiguityOutput, missingOutput] = await Promise.all([
      runStage2Requirements(this.llm, requestText, understanding).then((res) => {
        emit(2, 'Requirement Extraction', 'completed', Date.now() - tParallel1);
        return res;
      }),
      runStage3Ambiguities(this.llm, requestText, understanding).then((res) => {
        emit(3, 'Ambiguity Intelligence', 'completed', Date.now() - tParallel1);
        return res;
      }),
      runStage4MissingInfo(this.llm, requestText, understanding).then((res) => {
        emit(4, 'Missing Information Detection', 'completed', Date.now() - tParallel1);
        return res;
      }),
    ]);

    // Parallel Stage 5 & 6: Contradictions + Dependencies
    emit(5, 'Contradiction Detection', 'running');
    emit(6, 'Dependency & Scope Intelligence', 'running');
    const tParallel2 = Date.now();

    const [contradictionOutput, dependencyOutput] = await Promise.all([
      runStage5Contradictions(this.llm, requestText, reqOutput.requirements).then((res) => {
        emit(5, 'Contradiction Detection', 'completed', Date.now() - tParallel2);
        return res;
      }),
      runStage6Dependencies(this.llm, requestText, reqOutput.requirements).then((res) => {
        emit(6, 'Dependency & Scope Intelligence', 'completed', Date.now() - tParallel2);
        return res;
      }),
    ]);

    // Stage 8: Deliverables & Acceptance Criteria
    emit(8, 'Deliverables & Acceptance Criteria', 'running');
    const t8 = Date.now();
    const deliverablesOutput = await runStage8Deliverables(
      this.llm,
      requestText,
      reqOutput.requirements,
      dependencyOutput.unresolvedScopeDecisions
    );
    emit(8, 'Deliverables & Acceptance Criteria', 'completed', Date.now() - t8);

    // Evidence Validation Gate
    const validated = validateBriefEvidence({
      originalRequest: requestText,
      requirements: reqOutput.requirements,
      contradictions: contradictionOutput.contradictions,
      deliverables: deliverablesOutput.deliverables,
    });

    // Stage 9: Final Brief Synthesis
    emit(9, 'Final Brief Synthesis', 'running');
    const t9 = Date.now();
    const overview = await runStage9OverviewSynthesis(
      this.llm,
      understanding,
      validated.requirements,
      ambiguityOutput.ambiguities,
      missingOutput.missingDecisions,
      validated.contradictions
    );
    emit(9, 'Final Brief Synthesis', 'completed', Date.now() - t9);

    const scopeRisks = buildScopeRiskRadar({
      contradictions: validated.contradictions,
      missingDecisions: missingOutput.missingDecisions,
      ambiguities: ambiguityOutput.ambiguities,
    });

    const clarityOverview = computeScopeClarity({
      requirements: validated.requirements,
      ambiguities: ambiguityOutput.ambiguities,
      missingDecisions: missingOutput.missingDecisions,
      contradictions: validated.contradictions,
      questions: [],
    });

    return {
      id: randomUUID(),
      createdAt: new Date().toISOString(),
      originalRequest: requestText,
      understanding,
      overview,
      requirements: validated.requirements,
      ambiguities: ambiguityOutput.ambiguities,
      missingDecisions: missingOutput.missingDecisions,
      contradictions: validated.contradictions,
      dependencies: dependencyOutput.dependencies,
      unresolvedScopeDecisions: dependencyOutput.unresolvedScopeDecisions,
      deliverables: validated.deliverables,
      clientQuestions: [],
      scopeRisks,
      clarityOverview,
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
