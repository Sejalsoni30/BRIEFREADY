import { createApp } from './app.js';
import { env } from './config/env.js';
import { GeminiLlmClient } from './llm/geminiClient.js';
import { ModularBriefPipeline } from './pipeline/orchestrator.js';
import { FirestoreProjectRepository } from './db/projectRepository.js';

const llmClient = new GeminiLlmClient();
const pipelineService = new ModularBriefPipeline(llmClient);
const projectRepository = new FirestoreProjectRepository();
const app = createApp(pipelineService, projectRepository);

app.listen(env.PORT, () => {
  console.log(`BriefReady backend listening on http://localhost:${env.PORT}`);
});
