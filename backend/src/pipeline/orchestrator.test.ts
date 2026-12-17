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
});
