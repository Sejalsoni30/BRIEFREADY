import test from 'node:test';
import assert from 'node:assert/strict';
import { ProjectBriefSchema } from '@briefready/shared';
import type { LlmClient, StructuredPromptInput } from '../llm/geminiClient.js';
import { ModularBriefPipeline } from './orchestrator.js';

class MockLlmClient implements LlmClient {
  isConfigured() {
    return true;
  }

  async generateStructuredJson<T>(input: StructuredPromptInput<T>): Promise<T> {
    if (input.stageName.includes('Stage 1')) {
      return input.schema.parse({
        projectCategory: 'Web Application',
        businessDomain: 'Retail',
        primaryObjective: 'Launch an online store',
        intendedUsers: ['Shoppers'],
        mentionedFeatures: ['Stripe checkout'],
        constraints: [],
        technicalTerminology: ['Stripe'],
      });
    }
    if (input.stageName.includes('Stage 2')) {
      return input.schema.parse({
        requirements: [
          {
            id: 'REQ-1',
            description: 'Integrate Stripe checkout',
            supportingQuote: 'include Stripe checkout',
            category: 'technical',
            evidenceStatus: 'confirmed',
            quoteVerified: false,
          },
        ],
      });
    }
    if (input.stageName.includes('Stage 3')) {
      return input.schema.parse({
        ambiguities: [
          {
            id: 'AMB-1',
            originalPhrase: 'modern',
            context: 'modern website',
            whyAmbiguous: 'No design style specified.',
            possibleInterpretations: ['Minimalist UI', 'Editorial layout'],
            informationNeeded: 'Reference websites',
            priority: 'medium',
          },
        ],
      });
    }
    if (input.stageName.includes('Stage 4')) {
      return input.schema.parse({
        missingDecisions: [
          {
            id: 'MIS-1',
            dimension: 'budget',
            missingDecision: 'Target budget',
            whyItMatters: 'Guides architecture.',
            impactIfUnresolved: 'Cost mismatch.',
            recommendedQuestion: 'What is your target budget?',
            priority: 'high',
          },
        ],
      });
    }
    if (input.stageName.includes('Stage 5')) {
      return input.schema.parse({ contradictions: [] });
    }
    if (input.stageName.includes('Stage 6')) {
      return input.schema.parse({
        dependencies: [
          {
            id: 'DEP-1',
            sourceRequirement: 'Stripe checkout (REQ-1)',
            dependentComponent: 'Stripe Webhook Handler',
            dependencyType: 'explicit',
            rationale: 'Payment confirmation requires webhook verification.',
          },
        ],
        unresolvedScopeDecisions: ['Target launch date'],
      });
    }
    if (input.stageName.includes('Stage 7')) {
      return input.schema.parse({
        questions: [
          {
            id: 'Q-1',
            question: 'What is your target launch date?',
            priority: 'timeline_budget',
            rationale: 'No deadline specified.',
            relatedTopic: 'Timeline',
          },
        ],
      });
    }
    if (input.stageName.includes('Stage 8')) {
      return input.schema.parse({
        deliverables: [
          {
            id: 'DEL-1',
            title: 'Stripe Checkout Flow',
            description: 'Payment integration',
            classification: 'confirmed',
            supportingQuote: 'include Stripe checkout',
            acceptanceCriteria: [
              { id: 'AC-1', criterion: 'Test checkout completes', isProposed: true },
            ],
          },
        ],
      });
    }
    if (input.stageName === 'Ask BriefReady') {
      return input.schema.parse({
        answer: 'The biggest unresolved decision is the target launch date.',
        evidenceQuotes: ['include Stripe checkout'],
        inferences: ['No deadline was provided in the original text.'],
      });
    }
    if (input.stageName === 'Scope Change Comparison') {
      return input.schema.parse({
        newRequirements: ['Add Apple Pay support'],
        removedRequirements: [],
        modifiedRequirements: [],
        newAmbiguities: [],
        potentialScopeImpact: 'Adds payment gateway configuration effort.',
      });
    }
    return input.schema.parse({
      title: 'Online Store Brief',
      summary: 'Store with Stripe checkout.',
      objectives: ['Accept payments via Stripe'],
    });
  }
}

test('ModularBriefPipeline orchestrates stages and produces a valid ProjectBrief', async () => {
  const pipeline = new ModularBriefPipeline(new MockLlmClient());
  const events: string[] = [];

  const brief = await pipeline.analyzeRequest(
    'Please build a website and include Stripe checkout.',
    (status) => {
      events.push(`${status.stageNumber}:${status.status}`);
    }
  );

  assert.equal(ProjectBriefSchema.safeParse(brief).success, true);
  assert.equal(brief.requirements.length, 1);
  assert.equal(brief.deliverables.length, 1);
  assert.ok(events.includes('1:completed'));
  assert.ok(events.includes('9:completed'));

  const askRes = await pipeline.askBriefReady({
    brief,
    question: 'What is the biggest unresolved decision?',
  });
  assert.ok(askRes.answer.length > 0);
  assert.equal(askRes.evidenceQuotes.length, 1);

  const cmpRes = await pipeline.compareScopes({
    originalRequest: brief.originalRequest,
    updatedRequest: `${brief.originalRequest} Also add Apple Pay support.`,
  });
  assert.deepEqual(cmpRes.newRequirements, ['Add Apple Pay support']);
});
