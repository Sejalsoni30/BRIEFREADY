import type {
  AmbiguityItem,
  ClientQuestion,
  ContradictionItem,
  ExtractedRequirement,
  MissingDecision,
  ScopeClarityOverview,
  ScopeRiskItem,
} from '@briefready/shared';

export function buildScopeRiskRadar(params: {
  contradictions: ContradictionItem[];
  missingDecisions: MissingDecision[];
  ambiguities: AmbiguityItem[];
}): ScopeRiskItem[] {
  const risks: ScopeRiskItem[] = [];
  let idx = 1;

  for (const c of params.contradictions) {
    risks.push({
      id: `RISK-${idx++}`,
      title: `Conflicting Expectation: ${c.conflictingStatements[0]} vs. ${c.conflictingStatements[1]}`,
      riskLevel: c.severity === 'direct_conflict' ? 'critical' : 'high',
      category: 'Contradiction',
      whyItMatters: c.whyConflict,
      mitigationQuestion: c.clarificationNeeded,
    });
  }

  for (const m of params.missingDecisions) {
    if (m.priority === 'critical' || m.priority === 'high') {
      risks.push({
        id: `RISK-${idx++}`,
        title: `Unresolved Decision: ${m.missingDecision}`,
        riskLevel: m.priority,
        category: m.dimension,
        whyItMatters: `${m.whyItMatters} ${m.impactIfUnresolved}`,
        mitigationQuestion: m.recommendedQuestion,
      });
    }
  }

  for (const a of params.ambiguities) {
    if (a.priority === 'critical' || a.priority === 'high') {
      risks.push({
        id: `RISK-${idx++}`,
        title: `Ambiguous Scope Phrase: "${a.originalPhrase}"`,
        riskLevel: a.priority,
        category: 'Ambiguity',
        whyItMatters: a.whyAmbiguous,
        mitigationQuestion: `Clarify "${a.originalPhrase}": ${a.informationNeeded}`,
      });
    }
  }

  return risks;
}

export function computeScopeClarity(params: {
  requirements: ExtractedRequirement[];
  ambiguities: AmbiguityItem[];
  missingDecisions: MissingDecision[];
  contradictions: ContradictionItem[];
  questions: ClientQuestion[];
}): ScopeClarityOverview {
  const totalConfirmedRequirements = params.requirements.filter(
    (r) => r.evidenceStatus === 'confirmed'
  ).length;
  const totalInferredOrUnverified = params.requirements.length - totalConfirmedRequirements;

  const unresolvedAmbiguities = params.ambiguities.filter((a) => !a.resolved).length;
  const applicableMissingDecisions = params.missingDecisions.filter(
    (m) => m.isApplicableToProject
  ).length;
  const contradictionsCount = params.contradictions.length;

  const denominator =
    totalConfirmedRequirements +
    3 * contradictionsCount +
    unresolvedAmbiguities +
    applicableMissingDecisions +
    totalInferredOrUnverified;

  const clarityScore =
    totalConfirmedRequirements === 0 || denominator === 0
      ? 0
      : Math.round((100 * totalConfirmedRequirements) / denominator);

  return {
    totalConfirmedRequirements,
    totalInferredOrUnverified,
    ambiguitiesDetected: params.ambiguities.length,
    missingDecisionsCount: params.missingDecisions.length,
    contradictionsFound: contradictionsCount,
    questionsRequiringAnswers: params.questions.filter((q) => !q.answered).length,
    clarityScore,
    scoreMethodology:
      'Ratio formula: round(100 × confirmed requirements ÷ (confirmed + 3 × contradictions + unresolved ambiguities + applicable missing decisions + inferred/unverified requirements)). Returns 0 when no confirmed requirements exist. Never a validated probability of project success or AI accuracy score.',
  };
}
