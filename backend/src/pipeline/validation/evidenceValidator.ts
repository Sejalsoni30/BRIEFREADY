import type {
  ContradictionItem,
  DeliverableItem,
  ExtractedRequirement,
  ValidationIssue,
  ValidationReport,
} from '@briefready/shared';

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

export function quoteExistsInOriginal(originalRequest: string, quote: string): boolean {
  const cleanQuote = normalizeText(quote);
  if (cleanQuote.length < 3) return false;
  const cleanOriginal = normalizeText(originalRequest);
  return cleanOriginal.includes(cleanQuote);
}

export interface EvidenceValidationInput {
  originalRequest: string;
  requirements: ExtractedRequirement[];
  contradictions: ContradictionItem[];
  deliverables: DeliverableItem[];
}

export interface EvidenceValidationResult {
  requirements: ExtractedRequirement[];
  contradictions: ContradictionItem[];
  deliverables: DeliverableItem[];
  validationReport: ValidationReport;
}

export function validateBriefEvidence(
  input: EvidenceValidationInput
): EvidenceValidationResult {
  const issues: ValidationIssue[] = [];
  const seenDescriptions = new Set<string>();

  const validatedRequirements = input.requirements.map((req) => {
    const hasQuote = quoteExistsInOriginal(input.originalRequest, req.supportingQuote);
    const normDesc = normalizeText(req.description);

    if (seenDescriptions.has(normDesc)) {
      issues.push({
        stage: 'Stage 2: Requirement Extraction',
        issueType: 'duplicate_requirement',
        itemId: req.id,
        message: `Potential duplicate requirement detected: "${req.description}".`,
        autoCorrected: false,
      });
    }
    seenDescriptions.add(normDesc);

    if (req.evidenceStatus === 'confirmed' && !hasQuote) {
      issues.push({
        stage: 'Evidence Validation Gate',
        issueType: 'unverified_quote',
        itemId: req.id,
        message: `Requirement ${req.id} was marked "confirmed" but quote "${req.supportingQuote}" was not found verbatim in the original request. Downgraded to "unsupported".`,
        autoCorrected: true,
      });
      return {
        ...req,
        evidenceStatus: 'unsupported' as const,
        quoteVerified: false,
      };
    }

    return {
      ...req,
      quoteVerified: hasQuote,
    };
  });

  const validatedContradictions = input.contradictions.filter((c) => {
    const validQuotes = c.sourceQuotes.filter((q) =>
      quoteExistsInOriginal(input.originalRequest, q)
    );
    if (validQuotes.length < 2) {
      issues.push({
        stage: 'Stage 5: Contradiction Detection',
        issueType: 'unverified_quote',
        itemId: c.id,
        message: `Contradiction ${c.id} lacked two verifiable source quotes in the original request and was excluded.`,
        autoCorrected: true,
      });
      return false;
    }
    return true;
  });

  const validatedDeliverables = input.deliverables.map((del) => {
    if (del.classification === 'confirmed') {
      const hasQuote =
        Boolean(del.supportingQuote) &&
        quoteExistsInOriginal(input.originalRequest, del.supportingQuote!);
      if (!hasQuote) {
        issues.push({
          stage: 'Stage 8: Deliverables',
          issueType: 'unsupported_assumption',
          itemId: del.id,
          message: `Deliverable ${del.id} ("${del.title}") had no verified supporting quote; reclassified as "proposed".`,
          autoCorrected: true,
        });
        return {
          ...del,
          classification: 'proposed' as const,
        };
      }
    }
    return del;
  });

  const hasUnverifiedOrContradiction =
    validatedRequirements.some(
      (r) => r.evidenceStatus === 'unsupported' || r.evidenceStatus === 'needs_review'
    ) ||
    validatedContradictions.length > 0 ||
    issues.some((i) => !i.autoCorrected);

  return {
    requirements: validatedRequirements,
    contradictions: validatedContradictions,
    deliverables: validatedDeliverables,
    validationReport: {
      passed: issues.every((i) => i.autoCorrected || i.issueType === 'cross_section_contradiction'),
      needsReview: hasUnverifiedOrContradiction || issues.length > 0,
      issues,
      checkedAt: new Date().toISOString(),
    },
  };
}
