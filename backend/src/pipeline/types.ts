import type {
  AskBriefReadyRequest,
  AskBriefReadyResponse,
  PipelineStageStatus,
  ProjectBrief,
  ScopeComparisonRequest,
  ScopeComparisonResult,
} from '@briefready/shared';

export type StageProgressCallback = (status: PipelineStageStatus) => void;

export interface BriefPipelineService {
  analyzeRequest(
    requestText: string,
    onProgress?: StageProgressCallback
  ): Promise<ProjectBrief>;
  askBriefReady(input: AskBriefReadyRequest): Promise<AskBriefReadyResponse>;
  compareScopes(input: ScopeComparisonRequest): Promise<ScopeComparisonResult>;
}
