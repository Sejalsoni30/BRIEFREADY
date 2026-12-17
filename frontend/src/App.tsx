import { useEffect, useState } from 'react';
import { ShieldCheck, Layers, Activity } from 'lucide-react';
import type { EvidenceStatus } from '@briefready/shared';

interface HealthStatus {
  status: string;
  service: string;
  llmConfigured: boolean;
  model: string;
}

const CORE_STATUS_LABEL: Record<EvidenceStatus, string> = {
  confirmed: 'Confirmed by Quote',
  inferred: 'AI Suggestion / Inference',
  unsupported: 'Unsupported Assumption',
  needs_review: 'Needs Human Review',
};

export default function App() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<HealthStatus>;
      })
      .then(setHealth)
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Backend unavailable');
      });
  }, []);

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-2xl w-full rounded-2xl border border-slate-800 bg-slate-900/70 p-8 shadow-2xl space-y-6">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">BriefReady</h1>
            <p className="text-sm text-slate-400">
              Phase 1 Foundation — Architecture &amp; Workspace Setup
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-1">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-slate-400">
              <Activity className="w-3.5 h-3.5 text-emerald-400" />
              Backend Health
            </div>
            {health ? (
              <p className="text-sm font-medium text-emerald-400">
                Connected ({health.service} · {health.model})
              </p>
            ) : error ? (
              <p className="text-sm text-amber-400">Waiting for backend ({error})</p>
            ) : (
              <p className="text-sm text-slate-400">Checking...</p>
            )}
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-1">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-slate-400">
              <Layers className="w-3.5 h-3.5 text-indigo-400" />
              Shared Evidence Contract
            </div>
            <p className="text-sm text-slate-200">{CORE_STATUS_LABEL.confirmed}</p>
          </div>
        </div>
      </div>
    </main>
  );
}
