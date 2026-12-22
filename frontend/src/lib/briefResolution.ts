import type {
  ContradictionItem,
  ProjectBrief,
  ScopeClarityOverview,
  ValidationIssue,
} from '@briefready/shared';

export type Stage9DisplayStatus =
  | 'completed'
  | 'needs_review'
  | 'resolved'
  | 'ready_for_client';

export interface Stage9Evaluation {
  status: Stage9DisplayStatus;
  label: string;
  headline: string;
  openContradictions: ContradictionItem[];
  pendingClientContradictions: ContradictionItem[];
  resolvedContradictions: ContradictionItem[];
  openMissingCount: number;
  pendingClientMissingCount: number;
  unresolvedIssues: ValidationIssue[];
}

export interface ContradictionResolutionOption {
  id: string;
  label: string;
  status: 'resolved' | 'pending_client';
  choice: string;
  note: string;
  variant: 'primary' | 'secondary' | 'client';
}

export function isContradictionOpen(c: ContradictionItem): boolean {
  return (c.resolutionStatus ?? 'open') === 'open';
}

export function isMissingOpen(m: { resolutionStatus?: 'open' | 'resolved' | 'pending_client' }): boolean {
  return (m.resolutionStatus ?? 'open') === 'open';
}

export function recalculateClarityOverview(brief: ProjectBrief): ScopeClarityOverview {
  const totalConfirmedRequirements = brief.requirements.filter(
    (r) => r.evidenceStatus === 'confirmed'
  ).length;
  const totalInferredOrUnverified = brief.requirements.length - totalConfirmedRequirements;

  const unresolvedAmbiguities = brief.ambiguities.filter((a) => !a.resolved).length;
  const openApplicableMissing = brief.missingDecisions.filter(
    (m) => m.isApplicableToProject && isMissingOpen(m)
  ).length;
  const openContradictions = brief.contradictions.filter(isContradictionOpen).length;

  const denominator =
    totalConfirmedRequirements +
    3 * openContradictions +
    unresolvedAmbiguities +
    openApplicableMissing +
    totalInferredOrUnverified;

  const clarityScore =
    totalConfirmedRequirements === 0 || denominator === 0
      ? 0
      : Math.round((100 * totalConfirmedRequirements) / denominator);

  return {
    totalConfirmedRequirements,
    totalInferredOrUnverified,
    ambiguitiesDetected: brief.ambiguities.length,
    missingDecisionsCount: brief.missingDecisions.length,
    contradictionsFound: openContradictions,
    questionsRequiringAnswers: brief.clientQuestions.filter((q) => !q.answered).length,
    clarityScore,
    scoreMethodology:
      'Ratio formula: round(100 × confirmed requirements ÷ (confirmed + 3 × open contradictions + unresolved ambiguities + open applicable missing decisions + inferred/unverified requirements)). Resolving or marking an item pending client clarification updates the score dynamically without modifying the original request. Never a validated probability of project success or AI accuracy score.',
  };
}

export function withRecalculatedClarity(brief: ProjectBrief): ProjectBrief {
  return {
    ...brief,
    clarityOverview: recalculateClarityOverview(brief),
  };
}

export function evaluateStage9State(brief: ProjectBrief): Stage9Evaluation {
  const openContradictions = brief.contradictions.filter(isContradictionOpen);
  const pendingClientContradictions = brief.contradictions.filter(
    (c) => c.resolutionStatus === 'pending_client'
  );
  const resolvedContradictions = brief.contradictions.filter(
    (c) => c.resolutionStatus === 'resolved'
  );

  const openMissingCount = brief.missingDecisions.filter(
    (m) => m.isApplicableToProject && isMissingOpen(m)
  ).length;
  const pendingClientMissingCount = brief.missingDecisions.filter(
    (m) => m.isApplicableToProject && m.resolutionStatus === 'pending_client'
  ).length;
  const resolvedMissingCount = brief.missingDecisions.filter(
    (m) => m.isApplicableToProject && m.resolutionStatus === 'resolved'
  ).length;

  const contradictionMap = new Map(brief.contradictions.map((c) => [c.id, c]));

  const unresolvedIssues = brief.validationReport.issues.filter((iss) => {
    if (iss.issueType === 'cross_section_contradiction' && iss.itemId) {
      const target = contradictionMap.get(iss.itemId);
      if (target && !isContradictionOpen(target)) {
        return false;
      }
    }
    return true;
  });

  if (openContradictions.length > 0 || unresolvedIssues.length > 0) {
    return {
      status: 'needs_review',
      label: 'Needs Review',
      headline:
        openContradictions.length > 0
          ? `The Evidence Gate flagged ${openContradictions.length} unresolved contradiction${openContradictions.length === 1 ? '' : 's'} (${openContradictions.map((c) => c.id).join(', ')}) against the original request.`
          : 'The Evidence Gate flagged items it could not verify against the original request. Please review them.',
      openContradictions,
      pendingClientContradictions,
      resolvedContradictions,
      openMissingCount,
      pendingClientMissingCount,
      unresolvedIssues,
    };
  }

  if (pendingClientContradictions.length > 0 || pendingClientMissingCount > 0) {
    const waitingParts: string[] = [];
    if (pendingClientContradictions.length > 0) {
      waitingParts.push(
        `${pendingClientContradictions.length} conflict${pendingClientContradictions.length === 1 ? '' : 's'} (${pendingClientContradictions.map((c) => c.id).join(', ')})`
      );
    }
    if (pendingClientMissingCount > 0) {
      waitingParts.push(
        `${pendingClientMissingCount} missing decision${pendingClientMissingCount === 1 ? '' : 's'}`
      );
    }
    return {
      status: 'ready_for_client',
      label: 'Ready for Client',
      headline: `All internal checks addressed. Queued ${waitingParts.join(' and ')} for client clarification without altering the verbatim request.`,
      openContradictions,
      pendingClientContradictions,
      resolvedContradictions,
      openMissingCount,
      pendingClientMissingCount,
      unresolvedIssues,
    };
  }

  if (resolvedContradictions.length > 0 || resolvedMissingCount > 0 || brief.validationReport.needsReview) {
    return {
      status: 'resolved',
      label: 'Resolved',
      headline:
        resolvedContradictions.length > 0
          ? `Conflict${resolvedContradictions.length === 1 ? '' : 's'} resolved (${resolvedContradictions.map((c) => c.id).join(', ')}). Original client quotes remain preserved verbatim for auditability.`
          : 'All flagged items have been resolved. Original client quotes remain preserved verbatim.',
      openContradictions,
      pendingClientContradictions,
      resolvedContradictions,
      openMissingCount,
      pendingClientMissingCount,
      unresolvedIssues,
    };
  }

  return {
    status: 'completed',
    label: 'All Quotes Verified',
    headline: 'All extracted requirements verified verbatim against the original client request.',
    openContradictions,
    pendingClientContradictions,
    resolvedContradictions,
    openMissingCount,
    pendingClientMissingCount,
    unresolvedIssues,
  };
}

function shortenStatement(text: string, maxLen = 46): string {
  const clean = text.trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

export function getContradictionResolutionOptions(
  c: ContradictionItem
): ContradictionResolutionOption[] {
  const combined = `${c.conflictingStatements[0]} ${c.conflictingStatements[1]} ${c.sourceQuotes.join(' ')}`.toLowerCase();
  const isPublicVsLoginConflict =
    /(public|without.*account|unauthenticated|guest|browse)/.test(combined) &&
    /(login|account|sign[\s-]?in|auth|every page)/.test(combined);

  if (isPublicVsLoginConflict) {
    return [
      {
        id: 'public_catalog_login_protected',
        label: 'Public catalog + login for checkout/admin',
        status: 'resolved',
        choice: 'Public catalog + login for checkout/admin',
        note: 'Working decision: catalog browsing stays public while checkout, account, and admin routes require authentication. Confirm with client before build.',
        variant: 'primary',
      },
      {
        id: 'all_pages_login',
        label: 'All pages require login',
        status: 'resolved',
        choice: 'All pages require login',
        note: 'Working decision: every page requires user login, replacing public unauthenticated browsing. Confirm with client before build.',
        variant: 'secondary',
      },
      {
        id: 'ask_client',
        label: 'Ask client',
        status: 'pending_client',
        choice: 'Pending client clarification',
        note: 'Queued for client clarification in Client Questions before locking authentication routing.',
        variant: 'client',
      },
    ];
  }

  const optA = shortenStatement(c.conflictingStatements[0]);
  const optB = shortenStatement(c.conflictingStatements[1]);

  return [
    {
      id: 'prefer_a',
      label: `Keep: ${optA}`,
      status: 'resolved',
      choice: c.conflictingStatements[0],
      note: `Working decision: prioritize "${c.conflictingStatements[0]}". Original conflicting quotes stay preserved verbatim.`,
      variant: 'primary',
    },
    {
      id: 'prefer_b',
      label: `Keep: ${optB}`,
      status: 'resolved',
      choice: c.conflictingStatements[1],
      note: `Working decision: prioritize "${c.conflictingStatements[1]}". Original conflicting quotes stay preserved verbatim.`,
      variant: 'secondary',
    },
    {
      id: 'ask_client',
      label: 'Ask client',
      status: 'pending_client',
      choice: 'Pending client clarification',
      note: 'Queued for client clarification in Client Questions before development starts.',
      variant: 'client',
    },
  ];
}
