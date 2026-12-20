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
  const [backendWaking, setBackendWaking] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let wakeTimer: number | undefined;
    let retryTimer: number | undefined;

    const checkHealth = (attempt: number) => {
      if (cancelled) return;
      wakeTimer = window.setTimeout(() => {
        if (!cancelled) setBackendWaking(true);
      }, 3000);

      fetch(apiUrl('/api/health'))
        .then((res) => {
          window.clearTimeout(wakeTimer);
          if (cancelled) return;
          if (res.ok) {
            setBackendHealthy(true);
            setBackendWaking(false);
          } else {
            throw new Error(`HTTP ${res.status}`);
          }
        })
        .catch(() => {
          window.clearTimeout(wakeTimer);
          if (cancelled) return;
          setBackendHealthy(false);
          if (attempt < 3) {
            setBackendWaking(true);
            retryTimer = window.setTimeout(() => checkHealth(attempt + 1), 6000);
          } else {
            setBackendWaking(false);
          }
        });
    };

    checkHealth(0);

    return () => {
      cancelled = true;
      window.clearTimeout(wakeTimer);
      window.clearTimeout(retryTimer);
    };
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
        backendWaking={backendWaking}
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
