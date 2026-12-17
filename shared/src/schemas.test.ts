import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AnalyzeRequestPayloadSchema,
  ContradictionItemSchema,
  ExtractedRequirementSchema,
  ProjectBriefSchema,
} from './schemas.js';

test('AnalyzeRequestPayloadSchema validates request length bounds', () => {
  assert.equal(
    AnalyzeRequestPayloadSchema.safeParse({ requestText: 'short' }).success,
    false
  );
  assert.equal(
    AnalyzeRequestPayloadSchema.safeParse({
      requestText: 'Build a responsive client portal with login and billing.',
    }).success,
    true
  );
});

test('ExtractedRequirementSchema enforces valid evidenceStatus and category', () => {
  const valid = ExtractedRequirementSchema.safeParse({
    id: 'REQ-1',
    description: 'Users must log in with email and password.',
    supportingQuote: 'users must log in with email and password',
    category: 'functional',
    evidenceStatus: 'confirmed',
    quoteVerified: true,
  });
  assert.equal(valid.success, true);

  const invalid = ExtractedRequirementSchema.safeParse({
    id: 'REQ-2',
    description: 'Something',
    supportingQuote: '',
    category: 'unknown_category',
    evidenceStatus: 'confirmed',
  });
  assert.equal(invalid.success, false);
});

test('ContradictionItemSchema requires at least two source quotes', () => {
  const invalid = ContradictionItemSchema.safeParse({
    id: 'CON-1',
    conflictingStatements: ['Public access', 'Login required'],
    sourceQuotes: ['only one quote'],
    whyConflict: 'Access rules conflict',
    clarificationNeeded: 'Which pages are public?',
    severity: 'direct_conflict',
  });
  assert.equal(invalid.success, false);
});

test('ProjectBriefSchema validates a complete brief structure', () => {
  const sampleBrief = {
    id: 'brief-001',
    createdAt: new Date().toISOString(),
    originalRequest: 'Build a modern e-commerce site with Stripe checkout.',
    understanding: {
      projectCategory: 'Web Application',
      businessDomain: 'E-commerce',
      primaryObjective: 'Launch an online store with checkout',
      intendedUsers: ['Shoppers', 'Store Admin'],
      mentionedFeatures: ['Stripe checkout'],
      constraints: [],
      technicalTerminology: ['Stripe'],
    },
    overview: {
      title: 'E-Commerce Storefront Brief',
      summary: 'Online store with Stripe checkout.',
      objectives: ['Enable online purchases via Stripe'],
    },
    requirements: [],
    ambiguities: [],
    missingDecisions: [],
    contradictions: [],
    dependencies: [],
    unresolvedScopeDecisions: [],
    deliverables: [],
    clientQuestions: [],
    scopeRisks: [],
    clarityOverview: {
      totalConfirmedRequirements: 1,
      totalInferredOrUnverified: 0,
      ambiguitiesDetected: 1,
      missingDecisionsCount: 3,
      contradictionsFound: 0,
      questionsRequiringAnswers: 3,
      clarityScore: 45,
      scoreMethodology: 'Heuristic ratio of confirmed requirements vs open ambiguities and missing decisions.',
    },
    validationReport: {
      passed: true,
      needsReview: false,
      issues: [],
      checkedAt: new Date().toISOString(),
    },
  };

  const parsed = ProjectBriefSchema.safeParse(sampleBrief);
  assert.equal(parsed.success, true);
});
