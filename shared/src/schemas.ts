import { z } from 'zod';

// ============================================================================
// Core Evidence & Trust Enums
// ============================================================================

export const EvidenceStatusSchema = z.enum([
  'confirmed',
  'inferred',
  'unsupported',
  'needs_review',
]);
export type EvidenceStatus = z.infer<typeof EvidenceStatusSchema>;

const toLowerString = (v: unknown) =>
  typeof v === 'string' ? v.trim().toLowerCase().replace(/\s+/g, '_') : v;

export const PriorityLevelSchema = z.preprocess(
  toLowerString,
  z.enum(['critical', 'high', 'medium', 'low'])
);
export type PriorityLevel = z.infer<typeof PriorityLevelSchema>;

export const RequirementCategorySchema = z.preprocess(
  toLowerString,
  z.enum([
    'functional',
    'non_functional',
    'business',
    'design',
    'technical',
    'constraint',
  ])
);
export type RequirementCategory = z.infer<typeof RequirementCategorySchema>;

// ============================================================================
// Stage 1: Request Understanding Engine
// ============================================================================

export const RequestUnderstandingSchema = z.object({
  projectCategory: z.string().min(1),
  businessDomain: z.string().min(1),
  primaryObjective: z.string().min(1),
  intendedUsers: z.array(z.string()),
  mentionedFeatures: z.array(z.string()),
  constraints: z.array(z.string()),
  technicalTerminology: z.array(z.string()),
});
export type RequestUnderstanding = z.infer<typeof RequestUnderstandingSchema>;

// ============================================================================
// Stage 2: Requirement Extraction Engine
// ============================================================================

export const ExtractedRequirementSchema = z.object({
  id: z.string().min(1),
  description: z.string().min(1),
  supportingQuote: z.string(),
  category: RequirementCategorySchema,
  evidenceStatus: EvidenceStatusSchema,
  quoteVerified: z.boolean().default(false),
  /** Heuristic indicator only — never proof of correctness */
  confidenceScore: z.number().min(0).max(1).optional(),
});
export type ExtractedRequirement = z.infer<typeof ExtractedRequirementSchema>;

export const RequirementExtractionOutputSchema = z.object({
  requirements: z.array(ExtractedRequirementSchema),
});
export type RequirementExtractionOutput = z.infer<typeof RequirementExtractionOutputSchema>;

// ============================================================================
// Stage 3: Ambiguity Intelligence Engine
// ============================================================================

export const AmbiguityItemSchema = z.object({
  id: z.string().min(1),
  originalPhrase: z.string().min(1),
  context: z.string().min(1),
  whyAmbiguous: z.string().min(1),
  /** Clearly labeled as possibilities, never definitive interpretations */
  possibleInterpretations: z.array(z.string()).min(1),
  informationNeeded: z.string().min(1),
  priority: PriorityLevelSchema,
  resolved: z.boolean().default(false),
  resolutionNote: z.string().optional(),
});
export type AmbiguityItem = z.infer<typeof AmbiguityItemSchema>;

export const AmbiguityAnalysisOutputSchema = z.object({
  ambiguities: z.array(AmbiguityItemSchema),
});
export type AmbiguityAnalysisOutput = z.infer<typeof AmbiguityAnalysisOutputSchema>;

// ============================================================================
// Stage 4: Missing Information Detection Engine
// ============================================================================

export const MissingDimensionSchema = z.preprocess(
  (v) => {
    const norm = toLowerString(v);
    const allowed = [
      'pages_or_screens',
      'features_and_workflows',
      'target_audience',
      'design_references',
      'content_ownership',
      'technology_constraints',
      'authentication',
      'third_party_services',
      'budget',
      'timeline',
      'deployment',
      'maintenance',
      'acceptance_criteria',
      'other',
    ];
    return typeof norm === 'string' && allowed.includes(norm) ? norm : 'other';
  },
  z.enum([
    'pages_or_screens',
    'features_and_workflows',
    'target_audience',
    'design_references',
    'content_ownership',
    'technology_constraints',
    'authentication',
    'third_party_services',
    'budget',
    'timeline',
    'deployment',
    'maintenance',
    'acceptance_criteria',
    'other',
  ])
);
export type MissingDimension = z.infer<typeof MissingDimensionSchema>;

export const ResolutionStatusSchema = z.enum([
  'open',
  'resolved',
  'pending_client',
]);
export type ResolutionStatus = z.infer<typeof ResolutionStatusSchema>;

export const MissingDecisionSchema = z.object({
  id: z.string().min(1),
  dimension: MissingDimensionSchema,
  missingDecision: z.string().min(1),
  whyItMatters: z.string().min(1),
  impactIfUnresolved: z.string().min(1),
  recommendedQuestion: z.string().min(1),
  priority: PriorityLevelSchema,
  isApplicableToProject: z.boolean().default(true),
  resolutionStatus: ResolutionStatusSchema.optional(),
  resolutionNote: z.string().optional(),
});
export type MissingDecision = z.infer<typeof MissingDecisionSchema>;

export const MissingInformationOutputSchema = z.object({
  missingDecisions: z.array(MissingDecisionSchema),
});
export type MissingInformationOutput = z.infer<typeof MissingInformationOutputSchema>;

// ============================================================================
// Stage 5: Contradiction Detection Engine
// ============================================================================

export const ContradictionItemSchema = z.object({
  id: z.string().min(1),
  conflictingStatements: z.tuple([z.string().min(1), z.string().min(1)]),
  sourceQuotes: z.array(z.string().min(1)).min(2),
  whyConflict: z.string().min(1),
  clarificationNeeded: z.string().min(1),
  severity: z.enum(['direct_conflict', 'potential_conflict']),
  resolutionStatus: ResolutionStatusSchema.optional(),
  resolutionChoice: z.string().optional(),
  resolutionNote: z.string().optional(),
});
export type ContradictionItem = z.infer<typeof ContradictionItemSchema>;

export const ContradictionAnalysisOutputSchema = z.object({
  contradictions: z.array(ContradictionItemSchema),
});
export type ContradictionAnalysisOutput = z.infer<typeof ContradictionAnalysisOutputSchema>;

// ============================================================================
// Stage 6: Dependency & Scope Intelligence Engine
// ============================================================================

export const DependencyTypeSchema = z.preprocess(
  toLowerString,
  z.enum(['explicit', 'potential', 'optional_recommendation'])
);
export type DependencyType = z.infer<typeof DependencyTypeSchema>;

export const DependencyItemSchema = z.object({
  id: z.string().min(1),
  sourceRequirement: z.string().min(1),
  dependentComponent: z.string().min(1),
  dependencyType: DependencyTypeSchema,
  rationale: z.string().min(1),
  unresolvedScopeDecision: z.string().optional(),
});
export type DependencyItem = z.infer<typeof DependencyItemSchema>;

export const DependencyAnalysisOutputSchema = z.object({
  dependencies: z.array(DependencyItemSchema),
  unresolvedScopeDecisions: z.array(z.string()),
});
export type DependencyAnalysisOutput = z.infer<typeof DependencyAnalysisOutputSchema>;

// ============================================================================
// Stage 7: Client Question Generation Engine
// ============================================================================

export const QuestionPrioritySchema = z.preprocess(
  toLowerString,
  z.enum([
    'critical_blocker',
    'important_scope',
    'timeline_budget',
    'optional_enhancement',
  ])
);
export type QuestionPriority = z.infer<typeof QuestionPrioritySchema>;

export const ClientQuestionSchema = z.object({
  id: z.string().min(1),
  question: z.string().min(1),
  priority: QuestionPrioritySchema,
  rationale: z.string().min(1),
  relatedTopic: z.string().min(1),
  answered: z.boolean().default(false),
  clientAnswer: z.string().optional(),
});
export type ClientQuestion = z.infer<typeof ClientQuestionSchema>;

export const ClientQuestionsOutputSchema = z.object({
  questions: z.array(ClientQuestionSchema),
});
export type ClientQuestionsOutput = z.infer<typeof ClientQuestionsOutputSchema>;

// ============================================================================
// Stage 8: Deliverables & Acceptance Criteria Engine
// ============================================================================

export const DeliverableClassificationSchema = z.preprocess(
  toLowerString,
  z.enum(['confirmed', 'proposed', 'unresolved'])
);
export type DeliverableClassification = z.infer<typeof DeliverableClassificationSchema>;

export const AcceptanceCriterionSchema = z.object({
  id: z.string().min(1),
  criterion: z.string().min(1),
  isProposed: z.boolean(),
  approved: z.boolean().default(false),
});
export type AcceptanceCriterion = z.infer<typeof AcceptanceCriterionSchema>;

export const DeliverableItemSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  classification: DeliverableClassificationSchema,
  approvalState: z.enum(['pending', 'approved', 'rejected']).default('pending'),
  completed: z.boolean().default(false),
  supportingQuote: z.string().optional(),
  acceptanceCriteria: z.array(AcceptanceCriterionSchema),
});
export type DeliverableItem = z.infer<typeof DeliverableItemSchema>;

export const DeliverablesOutputSchema = z.object({
  deliverables: z.array(DeliverableItemSchema),
});
export type DeliverablesOutput = z.infer<typeof DeliverablesOutputSchema>;

// ============================================================================
// Scope Risk Radar & Clarity Overview
// ============================================================================

export const ScopeRiskItemSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  riskLevel: PriorityLevelSchema,
  category: z.string().min(1),
  whyItMatters: z.string().min(1),
  mitigationQuestion: z.string().min(1),
});
export type ScopeRiskItem = z.infer<typeof ScopeRiskItemSchema>;

export const ScopeClarityOverviewSchema = z.object({
  totalConfirmedRequirements: z.number().int().nonnegative(),
  totalInferredOrUnverified: z.number().int().nonnegative(),
  ambiguitiesDetected: z.number().int().nonnegative(),
  missingDecisionsCount: z.number().int().nonnegative(),
  contradictionsFound: z.number().int().nonnegative(),
  questionsRequiringAnswers: z.number().int().nonnegative(),
  /** Heuristic clarity index (0-100), never presented as a probability of success */
  clarityScore: z.number().min(0).max(100),
  scoreMethodology: z.string().min(1),
});
export type ScopeClarityOverview = z.infer<typeof ScopeClarityOverviewSchema>;

// ============================================================================
// Validation Stage Output
// ============================================================================

export const ValidationIssueSchema = z.object({
  stage: z.string().min(1),
  issueType: z.enum([
    'unverified_quote',
    'unsupported_assumption',
    'duplicate_requirement',
    'classification_mismatch',
    'cross_section_contradiction',
    'missing_field',
  ]),
  itemId: z.string().optional(),
  message: z.string().min(1),
  autoCorrected: z.boolean().default(false),
});
export type ValidationIssue = z.infer<typeof ValidationIssueSchema>;

export const ValidationReportSchema = z.object({
  passed: z.boolean(),
  needsReview: z.boolean(),
  issues: z.array(ValidationIssueSchema),
  checkedAt: z.string(),
});
export type ValidationReport = z.infer<typeof ValidationReportSchema>;

// ============================================================================
// Stage 9: Final Synthesized Project Brief
// ============================================================================

export const ProjectBriefSchema = z.object({
  id: z.string().min(1),
  createdAt: z.string(),
  originalRequest: z.string().min(1),
  understanding: RequestUnderstandingSchema,
  overview: z.object({
    title: z.string().min(1),
    summary: z.string().min(1),
    objectives: z.array(z.string()),
  }),
  requirements: z.array(ExtractedRequirementSchema),
  ambiguities: z.array(AmbiguityItemSchema),
  missingDecisions: z.array(MissingDecisionSchema),
  contradictions: z.array(ContradictionItemSchema),
  dependencies: z.array(DependencyItemSchema),
  unresolvedScopeDecisions: z.array(z.string()),
  deliverables: z.array(DeliverableItemSchema),
  clientQuestions: z.array(ClientQuestionSchema),
  scopeRisks: z.array(ScopeRiskItemSchema),
  clarityOverview: ScopeClarityOverviewSchema,
  validationReport: ValidationReportSchema,
});
export type ProjectBrief = z.infer<typeof ProjectBriefSchema>;

// ============================================================================
// API Contracts (Analysis, Ask BriefReady, Scope Comparison)
// ============================================================================

export const AnalyzeRequestPayloadSchema = z.object({
  requestText: z
    .string()
    .trim()
    .min(10, 'Client request must be at least 10 characters.')
    .max(20000, 'Client request cannot exceed 20,000 characters.'),
});
export type AnalyzeRequestPayload = z.infer<typeof AnalyzeRequestPayloadSchema>;

export const PipelineStageStatusSchema = z.object({
  stageNumber: z.number().int().min(1).max(10),
  stageName: z.string().min(1),
  status: z.enum([
    'pending',
    'running',
    'completed',
    'failed',
    'needs_review',
    'resolved',
    'ready_for_client',
  ]),
  durationMs: z.number().nonnegative().optional(),
  message: z.string().optional(),
});
export type PipelineStageStatus = z.infer<typeof PipelineStageStatusSchema>;

export const AskBriefReadyRequestSchema = z.object({
  brief: ProjectBriefSchema,
  question: z.string().trim().min(2).max(1000),
});
export type AskBriefReadyRequest = z.infer<typeof AskBriefReadyRequestSchema>;

export const AskBriefReadyResponseSchema = z.object({
  answer: z.string().min(1),
  evidenceQuotes: z.array(z.string()),
  inferences: z.array(z.string()),
});
export type AskBriefReadyResponse = z.infer<typeof AskBriefReadyResponseSchema>;

export const ScopeComparisonRequestSchema = z.object({
  originalRequest: z.string().trim().min(10).max(20000),
  updatedRequest: z.string().trim().min(10).max(20000),
});
export type ScopeComparisonRequest = z.infer<typeof ScopeComparisonRequestSchema>;

export const ScopeComparisonResultSchema = z.object({
  newRequirements: z.array(z.string()),
  removedRequirements: z.array(z.string()),
  modifiedRequirements: z.array(
    z.object({
      before: z.string(),
      after: z.string(),
      impactNote: z.string(),
    })
  ),
  newAmbiguities: z.array(z.string()),
  potentialScopeImpact: z.string(),
});
export type ScopeComparisonResult = z.infer<typeof ScopeComparisonResultSchema>;

// ============================================================================
// Firestore Projects, Versions & Public Read-Only Shares (Backend-Only DB)
// ============================================================================

export const EditedMapSchema = z.record(z.string(), z.boolean()).default({});
export type EditedMap = z.infer<typeof EditedMapSchema>;

export const SaveProjectRequestSchema = z.object({
  brief: ProjectBriefSchema,
  baseline: ProjectBriefSchema,
  editedMap: EditedMapSchema,
});
export type SaveProjectRequest = z.infer<typeof SaveProjectRequestSchema>;

export const UpdateProjectVersionRequestSchema = z.object({
  brief: ProjectBriefSchema,
  editedMap: EditedMapSchema,
});
export type UpdateProjectVersionRequest = z.infer<typeof UpdateProjectVersionRequestSchema>;

export const CreateShareRequestSchema = z.object({
  version: z.number().int().positive(),
});
export type CreateShareRequest = z.infer<typeof CreateShareRequestSchema>;

export const CompareVersionsRequestSchema = z.object({
  fromVersion: z.number().int().positive(),
  toVersion: z.number().int().positive(),
});
export type CompareVersionsRequest = z.infer<typeof CompareVersionsRequestSchema>;

export const ProjectVersionSummarySchema = z.object({
  version: z.number().int().positive(),
  title: z.string().min(1),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type ProjectVersionSummary = z.infer<typeof ProjectVersionSummarySchema>;

export const ProjectVersionRecordSchema = z.object({
  projectId: z.string().min(1),
  version: z.number().int().positive(),
  title: z.string().min(1),
  originalRequest: z.string().min(1),
  brief: ProjectBriefSchema,
  baseline: ProjectBriefSchema,
  editedMap: EditedMapSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type ProjectVersionRecord = z.infer<typeof ProjectVersionRecordSchema>;

export const CreateProjectResponseSchema = z.object({
  projectId: z.string().min(1),
  editToken: z.string().min(1),
  version: z.number().int().positive(),
  title: z.string().min(1),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type CreateProjectResponse = z.infer<typeof CreateProjectResponseSchema>;

export const ListVersionsResponseSchema = z.object({
  projectId: z.string().min(1),
  title: z.string().min(1),
  latestVersion: z.number().int().positive(),
  createdAt: z.string(),
  updatedAt: z.string(),
  versions: z.array(ProjectVersionSummarySchema),
});
export type ListVersionsResponse = z.infer<typeof ListVersionsResponseSchema>;

export const CompareVersionsResponseSchema = z.object({
  projectId: z.string().min(1),
  fromVersion: z.number().int().positive(),
  toVersion: z.number().int().positive(),
  originalRequest: z.string().min(1),
  updatedRequest: z.string().min(1),
  comparison: ScopeComparisonResultSchema,
});
export type CompareVersionsResponse = z.infer<typeof CompareVersionsResponseSchema>;

export const CreateShareResponseSchema = z.object({
  shareId: z.string().min(1),
  projectId: z.string().min(1),
  version: z.number().int().positive(),
  createdAt: z.string(),
});
export type CreateShareResponse = z.infer<typeof CreateShareResponseSchema>;

export const SharedBriefResponseSchema = z.object({
  shareId: z.string().min(1),
  projectId: z.string().min(1),
  version: z.number().int().positive(),
  title: z.string().min(1),
  originalRequest: z.string().min(1),
  brief: ProjectBriefSchema,
  editedMap: EditedMapSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type SharedBriefResponse = z.infer<typeof SharedBriefResponseSchema>;
