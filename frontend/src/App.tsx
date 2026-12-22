import { useEffect, useState } from 'react';
import type { ProjectBrief } from '@briefready/shared';
import LandingPage from './components/LandingPage.js';
import AnalysisWorkspace from './components/AnalysisWorkspace.js';
import SharedBriefView from './components/SharedBriefView.js';
import { DEMO_EXAMPLE_BRIEF } from './data/examplePresets.js';
import { apiUrl } from './lib/api.js';
import { useTheme } from './lib/theme.js';

type ActiveView = 'landing' | 'workspace';

function getShareIdFromPath(): string | null {
  const match = window.location.pathname.match(/^\/share\/([A-Za-z0-9_-]{8,64})\/?$/);
  return match ? match[1] : null;
}

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [shareId, setShareId] = useState<string | null>(() => getShareIdFromPath());
  const [view, setView] = useState<ActiveView>('landing');
  const [initialBrief, setInitialBrief] = useState<ProjectBrief | null>(null);
  const [backendHealthy, setBackendHealthy] = useState<boolean | null>(null);
  const [backendWaking, setBackendWaking] = useState(false);
  const [dbConfigured, setDbConfigured] = useState(false);

  useEffect(() => {
    const onPopState = () => setShareId(getShareIdFromPath());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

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
        .then(async (res) => {
          window.clearTimeout(wakeTimer);
          if (cancelled) return;
          if (res.ok) {
            const data = (await res.json().catch(() => ({}))) as { dbConfigured?: boolean };
            setBackendHealthy(true);
            setDbConfigured(Boolean(data.dbConfigured));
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

  if (shareId) {
    return (
      <SharedBriefView
        shareId={shareId}
        theme={theme}
        onToggleTheme={toggleTheme}
        onGoHome={() => {
          window.history.pushState({}, '', '/');
          setShareId(null);
          setView('landing');
        }}
      />
    );
  }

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
        dbConfigured={dbConfigured}
        theme={theme}
        onToggleTheme={toggleTheme}
        onBackToLanding={() => setView('landing')}
      />
    );
  }

  return (
    <LandingPage
      onStartAnalyzing={handleStartAnalyzing}
      onViewExample={handleViewExample}
      theme={theme}
      onToggleTheme={toggleTheme}
    />
  );
}
