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

  const penalty =
    params.contradictions.length * 18 +
    params.ambiguities.filter((a) => !a.resolved).length * 7 +
    params.missingDecisions.filter((m) => m.isApplicableToProject).length * 6 +
    totalInferredOrUnverified * 5;

  const base = totalConfirmedRequirements > 0 ? 100 : 50;
  const clarityScore = Math.max(5, Math.min(100, base - penalty));

  return {
    totalConfirmedRequirements,
    totalInferredOrUnverified,
    ambiguitiesDetected: params.ambiguities.length,
    missingDecisionsCount: params.missingDecisions.length,
    contradictionsFound: params.contradictions.length,
    questionsRequiringAnswers: params.questions.filter((q) => !q.answered).length,
    clarityScore,
    scoreMethodology:
      'Heuristic index starting from 100 (50 if no confirmed requirements), penalized by contradictions (-18), unresolved ambiguities (-7), missing decisions (-6), and unverified requirements (-5). Never a validated probability of project success.',
  };
}
