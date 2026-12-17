import { createApp } from './app.js';
import { env } from './config/env.js';
import { GeminiLlmClient } from './llm/geminiClient.js';
import { ModularBriefPipeline } from './pipeline/orchestrator.js';

const llmClient = new GeminiLlmClient();
const pipelineService = new ModularBriefPipeline(llmClient);
const app = createApp(pipelineService);

app.listen(env.PORT, () => {
  console.log(`BriefReady backend listening on http://localhost:${env.PORT}`);
});
