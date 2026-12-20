import { randomUUID } from 'node:crypto';
import type {
  AskBriefReadyRequest,
  AskBriefReadyResponse,
  ProjectBrief,
  ScopeComparisonRequest,
  ScopeComparisonResult,
} from '@briefready/shared';
import type { LlmClient } from '../llm/geminiClient.js';
import type { BriefPipelineService, StageProgressCallback } from './types.js';
import { runStage1Understanding } from './stages/stage1Understanding.js';
import { runStage2Requirements } from './stages/stage2Requirements.js';
import { runStage3Ambiguities } from './stages/stage3Ambiguities.js';
import { runStage4MissingInfo } from './stages/stage4MissingInfo.js';
import { runStage5Contradictions } from './stages/stage5Contradictions.js';
import { runStage6Dependencies } from './stages/stage6Dependencies.js';
import { runStage7Questions } from './stages/stage7Questions.js';
import { runStage8Deliverables } from './stages/stage8Deliverables.js';
import { runStage9OverviewSynthesis } from './stages/stage9Synthesis.js';
import { runAskBriefReady } from './stages/askBriefReady.js';
import { runScopeComparison } from './stages/scopeComparison.js';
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
      status: 'pending' | 'running' | 'completed' | 'failed' | 'needs_review',
      durationMs?: number,
      message?: string
    ) => {
      onProgress?.({ stageNumber, stageName, status, durationMs, message });
    };

    const runTrackedStage = async <T>(
      stageNumber: number,
      stageName: string,
      fn: () => Promise<T>,
      deferCompleted = false
    ): Promise<T> => {
      emit(stageNumber, stageName, 'running');
      const start = Date.now();
      try {
        const result = await fn();
        if (!deferCompleted) {
          emit(stageNumber, stageName, 'completed', Date.now() - start);
        }
        return result;
      } catch (err) {
        const message = err instanceof Error ? err.message : `${stageName} failed`;
        emit(stageNumber, stageName, 'failed', Date.now() - start, message);
        throw err;
      }
    };

    // Stage 1: Request Understanding (critical foundation stage)
    const understanding = await runTrackedStage(1, 'Request Understanding', () =>
      runStage1Understanding(this.llm, requestText)
    );

    // Parallel Fan-Out: Stages 2, 3, 4
    const [reqOutput, ambiguityOutput, missingOutput] = await Promise.all([
      runTrackedStage(2, 'Requirement Extraction', () =>
        runStage2Requirements(this.llm, requestText, understanding)
      ),
      runTrackedStage(3, 'Ambiguity Intelligence', () =>
        runStage3Ambiguities(this.llm, requestText, understanding)
      ),
      runTrackedStage(4, 'Missing Information Detection', () =>
        runStage4MissingInfo(this.llm, requestText, understanding)
      ),
    ]);

    // Parallel Stage 5 & 6: Contradictions + Dependencies
    const [contradictionOutput, dependencyOutput] = await Promise.all([
      runTrackedStage(5, 'Contradiction Detection', () =>
        runStage5Contradictions(this.llm, requestText, reqOutput.requirements)
      ),
      runTrackedStage(6, 'Dependency & Scope Intelligence', () =>
        runStage6Dependencies(this.llm, requestText, reqOutput.requirements)
      ),
    ]);

    // Parallel Stage 7 & 8: Client Questions + Deliverables
    const [questionsOutput, deliverablesOutput] = await Promise.all([
      runTrackedStage(7, 'Client Question Generation', () =>
        runStage7Questions(
          this.llm,
          requestText,
          ambiguityOutput.ambiguities,
          missingOutput.missingDecisions,
          contradictionOutput.contradictions
        )
      ),
      runTrackedStage(8, 'Deliverables & Acceptance Criteria', () =>
        runStage8Deliverables(
          this.llm,
          requestText,
          reqOutput.requirements,
          dependencyOutput.unresolvedScopeDecisions
        )
      ),
    ]);

    // Deterministic Evidence Validation Gate FIRST, then Stage 9 Synthesis
    emit(9, 'Evidence Gate & Brief Synthesis', 'running');
    const t9 = Date.now();
    const validated = validateBriefEvidence({
      originalRequest: requestText,
      requirements: reqOutput.requirements,
      contradictions: contradictionOutput.contradictions,
      deliverables: deliverablesOutput.deliverables,
    });

    let overview;
    try {
      overview = await runStage9OverviewSynthesis(
        this.llm,
        understanding,
        validated.requirements,
        ambiguityOutput.ambiguities,
        missingOutput.missingDecisions,
        validated.contradictions
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Evidence Gate & Brief Synthesis failed';
      emit(9, 'Evidence Gate & Brief Synthesis', 'failed', Date.now() - t9, message);
      throw err;
    }

    const reviewReasons: string[] = [];
    if (validated.validationReport.issues.length > 0) {
      reviewReasons.push(
        `${validated.validationReport.issues.length} validation note(s)`
      );
    }
    if (validated.contradictions.length > 0) {
      reviewReasons.push(
        `${validated.contradictions.length} contradiction(s)`
      );
    }

    emit(
      9,
      'Evidence Gate & Brief Synthesis',
      validated.validationReport.needsReview ? 'needs_review' : 'completed',
      Date.now() - t9,
      validated.validationReport.needsReview
        ? `${reviewReasons.join(' and ') || 'Uncertainty'} flagged for human review`
        : undefined
    );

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
      questions: questionsOutput.questions,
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
      clientQuestions: questionsOutput.questions,
      scopeRisks,
      clarityOverview,
      validationReport: validated.validationReport,
    };
  }

  async askBriefReady(input: AskBriefReadyRequest): Promise<AskBriefReadyResponse> {
    return runAskBriefReady(this.llm, input);
  }

  async compareScopes(input: ScopeComparisonRequest): Promise<ScopeComparisonResult> {
    return runScopeComparison(this.llm, input);
  }
}
