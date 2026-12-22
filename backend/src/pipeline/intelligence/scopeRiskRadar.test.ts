import test from 'node:test';
import assert from 'node:assert/strict';
import { computeScopeClarity } from './scopeRiskRadar.js';

test('computeScopeClarity returns 0 when confirmed requirements count is 0', () => {
  const empty = computeScopeClarity({
    requirements: [],
    ambiguities: [],
    missingDecisions: [],
    contradictions: [],
    questions: [],
  });
  assert.equal(empty.clarityScore, 0);

  const onlyUnverified = computeScopeClarity({
    requirements: [
      {
        id: 'REQ-1',
        description: 'Implied feature',
        supportingQuote: 'modern site',
        category: 'functional',
        evidenceStatus: 'inferred',
        quoteVerified: false,
      },
    ],
    ambiguities: [
      {
        id: 'AMB-1',
        originalPhrase: 'modern',
        context: 'modern site',
        whyAmbiguous: 'Subjective style term',
        possibleInterpretations: ['Minimalist', 'Bold'],
        informationNeeded: 'Design references',
        priority: 'medium',
        resolved: false,
      },
    ],
    missingDecisions: [],
    contradictions: [],
    questions: [],
  });
  assert.equal(onlyUnverified.clarityScore, 0);
});

test('computeScopeClarity scores a clean request higher than a vague one and matches exact formula', () => {
  const clean = computeScopeClarity({
    requirements: [
      {
        id: 'REQ-1',
        description: 'Public marketing homepage',
        supportingQuote: 'public marketing homepage',
        category: 'functional',
        evidenceStatus: 'confirmed',
        quoteVerified: true,
      },
      {
        id: 'REQ-2',
        description: 'Contact form emailing sales@example.com',
        supportingQuote: 'contact form emailing sales@example.com',
        category: 'functional',
        evidenceStatus: 'confirmed',
        quoteVerified: true,
      },
    ],
    ambiguities: [
      {
        id: 'AMB-1',
        originalPhrase: 'clean look',
        context: 'clean look',
        whyAmbiguous: 'Already resolved',
        possibleInterpretations: ['Minimal'],
        informationNeeded: 'Done',
        priority: 'low',
        resolved: true,
      },
    ],
    missingDecisions: [
      {
        id: 'MIS-1',
        dimension: 'authentication',
        missingDecision: 'Auth method',
        whyItMatters: 'Not applicable to static brochure site',
        impactIfUnresolved: 'None',
        recommendedQuestion: 'N/A',
        priority: 'low',
        isApplicableToProject: false,
      },
    ],
    contradictions: [],
    questions: [],
  });

  // confirmed=2, unresolvedAmbiguities=0, applicableMissing=0, contradictions=0, unverified=0 => 100
  assert.equal(clean.clarityScore, 100);

  const vague = computeScopeClarity({
    requirements: [
      {
        id: 'REQ-1',
        description: 'Stripe checkout',
        supportingQuote: 'Stripe checkout',
        category: 'technical',
        evidenceStatus: 'confirmed',
        quoteVerified: true,
      },
      {
        id: 'REQ-2',
        description: 'Inferred admin roles',
        supportingQuote: 'admin panel',
        category: 'functional',
        evidenceStatus: 'inferred',
        quoteVerified: true,
      },
    ],
    ambiguities: [
      {
        id: 'AMB-1',
        originalPhrase: 'modern',
        context: 'modern site',
        whyAmbiguous: 'Subjective',
        possibleInterpretations: ['Minimal'],
        informationNeeded: 'References',
        priority: 'high',
        resolved: false,
      },
    ],
    missingDecisions: [
      {
        id: 'MIS-1',
        dimension: 'budget',
        missingDecision: 'Budget range',
        whyItMatters: 'Scoping',
        impactIfUnresolved: 'Cost mismatch',
        recommendedQuestion: 'What is your budget?',
        priority: 'critical',
        isApplicableToProject: true,
      },
    ],
    contradictions: [
      {
        id: 'CON-1',
        conflictingStatements: ['Public pages', 'Login on every page'],
        sourceQuotes: ['public pages', 'login on every page'],
        whyConflict: 'Incompatible',
        clarificationNeeded: 'Which pages are public?',
        severity: 'direct_conflict',
      },
    ],
    questions: [],
  });

  // confirmed=1, 3*1=3, unresolved=1, applicableMissing=1, unverified=1 => denom=7 => round(100/7)=14
  assert.equal(vague.clarityScore, 14);
  assert.ok(clean.clarityScore > vague.clarityScore);
  assert.match(vague.scoreMethodology, /round\(100/);
});

test('computeScopeClarity excludes resolved and pending_client contradictions and missing decisions', () => {
  const resolved = computeScopeClarity({
    requirements: [
      { id: 'REQ-1', description: 'Responsive', supportingQuote: 'responsive', category: 'non_functional', evidenceStatus: 'confirmed', quoteVerified: true },
      { id: 'REQ-2', description: 'Public catalog', supportingQuote: 'public catalog', category: 'functional', evidenceStatus: 'confirmed', quoteVerified: true },
      { id: 'REQ-3', description: 'Stripe checkout', supportingQuote: 'Stripe checkout', category: 'technical', evidenceStatus: 'confirmed', quoteVerified: true },
      { id: 'REQ-4', description: 'Admin panel', supportingQuote: 'admin panel', category: 'functional', evidenceStatus: 'confirmed', quoteVerified: true },
      { id: 'REQ-5', description: 'User login', supportingQuote: 'user login', category: 'functional', evidenceStatus: 'confirmed', quoteVerified: true },
    ],
    ambiguities: [
      { id: 'AMB-1', originalPhrase: 'modern', context: 'modern', whyAmbiguous: 'vague', possibleInterpretations: ['clean'], informationNeeded: 'refs', priority: 'high', resolved: false },
      { id: 'AMB-2', originalPhrase: 'quickly', context: 'quickly', whyAmbiguous: 'vague', possibleInterpretations: ['4 weeks'], informationNeeded: 'date', priority: 'critical', resolved: false },
      { id: 'AMB-3', originalPhrase: 'standard', context: 'standard', whyAmbiguous: 'vague', possibleInterpretations: ['cart'], informationNeeded: 'list', priority: 'critical', resolved: false },
    ],
    missingDecisions: [
      { id: 'MIS-1', dimension: 'budget', missingDecision: 'Budget', whyItMatters: 'cost', impactIfUnresolved: 'risk', recommendedQuestion: 'Budget?', priority: 'critical', isApplicableToProject: true, resolutionStatus: 'open' },
      { id: 'MIS-2', dimension: 'timeline', missingDecision: 'Timeline', whyItMatters: 'date', impactIfUnresolved: 'risk', recommendedQuestion: 'Date?', priority: 'critical', isApplicableToProject: true, resolutionStatus: 'open' },
      { id: 'MIS-3', dimension: 'content_ownership', missingDecision: 'Content', whyItMatters: 'copy', impactIfUnresolved: 'risk', recommendedQuestion: 'Copy?', priority: 'high', isApplicableToProject: true, resolutionStatus: 'open' },
      { id: 'MIS-4', dimension: 'third_party_services', missingDecision: 'Shipping', whyItMatters: 'ops', impactIfUnresolved: 'risk', recommendedQuestion: 'Shipping?', priority: 'high', isApplicableToProject: true, resolutionStatus: 'pending_client' },
    ],
    contradictions: [
      {
        id: 'CON-1',
        conflictingStatements: ['Public catalog', 'Every page login'],
        sourceQuotes: ['public catalog', 'every page login'],
        whyConflict: 'incompatible',
        clarificationNeeded: 'Which pages need login?',
        severity: 'direct_conflict',
        resolutionStatus: 'resolved',
        resolutionChoice: 'Public catalog + login for checkout/admin',
      },
    ],
    questions: [],
  });

  // confirmed=5, openContradictions=0, unresolvedAmb=3, openApplicableMissing=3, unverified=0 => denom=11 => round(500/11)=45
  assert.equal(resolved.totalConfirmedRequirements, 5);
  assert.equal(resolved.contradictionsFound, 0);
  assert.equal(resolved.clarityScore, 45);
});
