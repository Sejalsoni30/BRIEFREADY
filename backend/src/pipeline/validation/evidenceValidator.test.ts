import test from 'node:test';
import assert from 'node:assert/strict';
import { validateBriefEvidence } from './evidenceValidator.js';

test('validateBriefEvidence downgrades confirmed requirements with hallucinated quotes', () => {
  const result = validateBriefEvidence({
    originalRequest: 'Build a responsive website with Stripe checkout.',
    requirements: [
      {
        id: 'REQ-1',
        description: 'Support Stripe checkout',
        supportingQuote: 'Stripe checkout',
        category: 'technical',
        evidenceStatus: 'confirmed',
        quoteVerified: false,
      },
      {
        id: 'REQ-2',
        description: 'Support PayPal checkout',
        supportingQuote: 'PayPal integration',
        category: 'technical',
        evidenceStatus: 'confirmed',
        quoteVerified: false,
      },
    ],
    contradictions: [],
    deliverables: [
      {
        id: 'DEL-1',
        title: 'PayPal Flow',
        description: 'Unrequested payment gateway',
        classification: 'confirmed',
        approvalState: 'pending',
        completed: false,
        supportingQuote: 'PayPal integration',
        acceptanceCriteria: [],
      },
    ],
  });

  assert.equal(result.requirements[0].evidenceStatus, 'confirmed');
  assert.equal(result.requirements[0].quoteVerified, true);

  assert.equal(result.requirements[1].evidenceStatus, 'unsupported');
  assert.equal(result.requirements[1].quoteVerified, false);

  assert.equal(result.deliverables[0].classification, 'proposed');
  assert.equal(result.validationReport.needsReview, true);
  assert.ok(result.validationReport.issues.length >= 2);
});
