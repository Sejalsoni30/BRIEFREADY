import { useEffect, useState } from 'react';
import type { ProjectBrief } from '@briefready/shared';
import LandingPage from './components/LandingPage.js';
import AnalysisWorkspace from './components/AnalysisWorkspace.js';
import { DEMO_EXAMPLE_BRIEF } from './data/examplePresets.js';
import { apiUrl } from './lib/api.js';

type ActiveView = 'landing' | 'workspace';

export default function App() {
  const [view, setView] = useState<ActiveView>('landing');
  const [initialBrief, setInitialBrief] = useState<ProjectBrief | null>(null);
  const [backendHealthy, setBackendHealthy] = useState<boolean | null>(null);

  useEffect(() => {
    fetch(apiUrl('/api/health'))
      .then((res) => setBackendHealthy(res.ok))
      .catch(() => setBackendHealthy(false));
  }, []);

  const handleStartAnalyzing = () => {
    setInitialBrief(null);
    setView('workspace');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewExample = () => {
    setInitialBrief(structuredClone(DEMO_EXAMPLE_BRIEF));
    setView('workspace');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (view === 'workspace') {
    return (
      <AnalysisWorkspace
        initialBrief={initialBrief}
        backendHealthy={backendHealthy}
        onBackToLanding={() => setView('landing')}
      />
    );
  }

  return (
    <LandingPage
      onStartAnalyzing={handleStartAnalyzing}
      onViewExample={handleViewExample}
    />
  );
}
