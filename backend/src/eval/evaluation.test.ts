import test from 'node:test';
import assert from 'node:assert/strict';
import { AnalyzeRequestPayloadSchema } from '@briefready/shared';
import { SAMPLE_EVALUATION_CASES } from './sampleRequests.js';
import {
  quoteExistsInOriginal,
  validateBriefEvidence,
} from '../pipeline/validation/evidenceValidator.js';
import { buildScopeRiskRadar } from '../pipeline/intelligence/scopeRiskRadar.js';

test('Evaluation suite contains at least 15 valid, diverse client request cases', () => {
  assert.ok(SAMPLE_EVALUATION_CASES.length >= 15);
  for (const c of SAMPLE_EVALUATION_CASES) {
    const parsed = AnalyzeRequestPayloadSchema.safeParse({ requestText: c.requestText });
    assert.equal(parsed.success, true, `Case ${c.id} failed payload validation`);
  }
});

test('Quote traceability and unsupported-assumption guard hold across all 15 cases', () => {
  for (const c of SAMPLE_EVALUATION_CASES) {
    // 1. Verify expected keywords match verbatim in original request
    for (const kw of c.expectedSignals.expectedKeywords) {
      assert.equal(
        quoteExistsInOriginal(c.requestText, kw),
        true,
        `${c.id}: expected keyword "${kw}" should exist in original text`
      );
    }

    // 2. Verify hallucinated requirement is downgraded to unsupported
    const validation = validateBriefEvidence({
      originalRequest: c.requestText,
      requirements: [
        {
          id: 'REQ-HALLUCINATED',
          description: 'Unrequested blockchain ledger integration',
          supportingQuote: 'blockchain ledger integration',
          category: 'technical',
          evidenceStatus: 'confirmed',
          quoteVerified: false,
        },
      ],
      contradictions: [],
      deliverables: [],
    });

    assert.equal(validation.requirements[0].evidenceStatus, 'unsupported');
    assert.equal(validation.requirements[0].quoteVerified, false);
    assert.equal(validation.validationReport.needsReview, true);
  }
});

test('Scope Risk Radar flags critical contradictions when present', () => {
  const risks = buildScopeRiskRadar({
    contradictions: [
      {
        id: 'CON-1',
        conflictingStatements: ['Public catalog', 'Login on every page'],
        sourceQuotes: [
          'browse every page publicly without creating an account',
          'every page on the site to be locked behind user login',
        ],
        whyConflict: 'Public access and mandatory login on every page are mutually exclusive.',
        clarificationNeeded: 'Which routes should be public?',
        severity: 'direct_conflict',
      },
    ],
    missingDecisions: [],
    ambiguities: [],
  });

  assert.equal(risks.length, 1);
  assert.equal(risks[0].riskLevel, 'critical');
});
