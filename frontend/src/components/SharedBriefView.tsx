import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileSearch,
  GitBranch,
  HelpCircle,
  ListChecks,
  Lock,
  Quote,
  Radar,
} from 'lucide-react';
import type { SharedBriefResponse } from '@briefready/shared';
import BriefReadyLogo from './BriefReadyLogo.js';
import ThemeToggle from './ThemeToggle.js';
import { getPublicSharedBrief } from '../lib/projectApi.js';
import type { ThemeMode } from '../lib/theme.js';

interface SharedBriefViewProps {
  shareId: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onGoHome: () => void;
}

export default function SharedBriefView({
  shareId,
  theme,
  onToggleTheme,
  onGoHome,
}: SharedBriefViewProps) {
  const [shared, setShared] = useState<SharedBriefResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    getPublicSharedBrief(shareId)
      .then((data) => {
        if (!cancelled) setShared(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load shared brief.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [shareId]);

  const handleCopyMarkdown = async () => {
    if (!shared) return;
    const b = shared.brief;
    const md = [
      `# ${b.overview.title} (Version ${shared.version})`,
      '',
      '## Overview',
      b.overview.summary,
      '',
      '## Requirements',
      ...b.requirements.map(
        (r) => `- **${r.id}** [${r.category} · ${r.evidenceStatus}]: ${r.description} (Quote: "${r.supportingQuote}")`
      ),
      '',
      '## Ambiguities',
      ...b.ambiguities.map((a) => `- **${a.id}** ("${a.originalPhrase}"): ${a.whyAmbiguous}`),
      '',
      '## Missing Decisions',
      ...b.missingDecisions.map((m) => `- **${m.missingDecision}**: ${m.whyItMatters}`),
      '',
      '## Contradictions',
      ...b.contradictions.map(
        (c) => `- **${c.id}**: ${c.conflictingStatements.join(' vs. ')} — ${c.whyConflict}`
      ),
      '',
      '## Deliverables',
      ...b.deliverables.map((d) => `- [${d.completed ? 'x' : ' '}] **${d.title}** (${d.classification})`),
      '',
      '## Client Questions',
      ...b.clientQuestions.map((q, i) => `${i + 1}. [${q.priority}] ${q.question}`),
      '',
      '## Original Client Request (Verbatim)',
      `> ${shared.originalRequest}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(md);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleExportJson = () => {
    if (!shared) return;
    const blob = new Blob([JSON.stringify(shared, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `briefready-share-${shared.shareId}-v${shared.version}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#172554]">
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/90 backdrop-blur-xl px-4 sm:px-6 py-3">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <button onClick={onGoHome} className="flex items-center gap-2.5 text-left">
            <BriefReadyLogo size="sm" />
            <span className="font-semibold tracking-tight text-[#172554]">BriefReady</span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#69B9AD]/45 bg-[#69B9AD]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#172554]">
              <Lock className="h-3 w-3 text-[#69B9AD]" />
              Read-Only Client Brief
            </span>
          </button>
          <div className="flex items-center gap-2">
            <ThemeToggle theme={theme} onToggle={onToggleTheme} compact />
            {shared && (
              <>
                <button
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#172554] hover:bg-[#F8FAFC]"
                >
                  <Download className="h-3.5 w-3.5" />
                  JSON
                </button>
                <button
                  onClick={handleCopyMarkdown}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#3978E8] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2d68d4]"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy Brief'}
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 sm:px-6 py-8 space-y-6">
        {loading && (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center space-y-2 shadow-sm">
            <p className="text-sm font-semibold text-[#172554]">Loading shared project brief...</p>
            <p className="text-xs text-[#64748B]">
              On free hosting (Render), the first load may take up to ~50 seconds to wake up.
            </p>
          </div>
        )}

        {!loading && error && (
          <div className="rounded-2xl border border-[#DC5555]/30 bg-white p-8 text-center space-y-3 shadow-sm">
            <AlertTriangle className="h-7 w-7 text-[#DC5555] mx-auto" />
            <h1 className="text-lg font-bold text-[#172554]">Shared Brief Unavailable</h1>
            <p className="text-sm text-[#64748B]">{error}</p>
            <button
              onClick={onGoHome}
              className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-[#3978E8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2d68d4]"
            >
              Open BriefReady
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {!loading && shared && (
          <>
            {/* Header Summary */}
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-4 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="rounded-md bg-[#3978E8]/10 px-2 py-0.5 text-[11px] font-semibold text-[#3978E8]">
                      Version {shared.version}
                    </span>
                    <span className="text-xs text-[#64748B]">
                      Updated {new Date(shared.updatedAt).toLocaleString()}
                    </span>
                  </div>
                  <h1 className="text-2xl font-bold text-[#172554]">{shared.brief.overview.title}</h1>
                </div>
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2 text-center">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Clarity Index
                  </div>
                  <div className="text-xl font-extrabold text-[#3978E8]">
                    {shared.brief.clarityOverview.clarityScore}/100
                  </div>
                </div>
              </div>
              <p className="text-sm text-[#64748B] leading-relaxed">{shared.brief.overview.summary}</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <MiniStat label="Confirmed Reqs" value={shared.brief.requirements.filter((r) => r.evidenceStatus === 'confirmed').length} color="text-[#16A34A]" />
                <MiniStat label="Ambiguities" value={shared.brief.ambiguities.filter((a) => !a.resolved).length} color="text-[#D99A32]" />
                <MiniStat label="Missing Decisions" value={shared.brief.missingDecisions.filter((m) => (m.resolutionStatus ?? 'open') === 'open').length} color="text-[#3978E8]" />
                <MiniStat label="Open Contradictions" value={shared.brief.contradictions.filter((c) => (c.resolutionStatus ?? 'open') === 'open').length} color="text-[#DC5555]" />
              </div>
            </div>

            {/* Original Verbatim Request */}
            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-2 shadow-sm">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Original Client Request (Preserved Verbatim)
              </h2>
              <blockquote className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 font-mono text-sm text-[#172554] leading-relaxed whitespace-pre-wrap">
                {shared.originalRequest}
              </blockquote>
            </section>

            {/* Requirements */}
            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-3 shadow-sm">
              <h2 className="text-base font-semibold text-[#172554]">Requirements &amp; Evidence Quotes</h2>
              {shared.brief.requirements.length === 0 ? (
                <p className="text-xs text-[#64748B]">No requirements recorded.</p>
              ) : (
                <div className="space-y-2.5">
                  {shared.brief.requirements.map((req) => (
                    <div key={req.id} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-semibold text-[#64748B]">{req.id}</span>
                        <span className="rounded-md bg-white border border-[#E2E8F0] px-2 py-0.5 text-[#64748B]">{req.category}</span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#16A34A]/10 px-2 py-0.5 font-medium text-[#16A34A]">
                          <CheckCircle2 className="h-3 w-3" />
                          {req.evidenceStatus}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-[#172554]">{req.description}</p>
                      <p className="inline-flex items-center gap-1.5 text-xs text-[#3978E8]">
                        <Quote className="h-3 w-3 shrink-0" />
                        &ldquo;{req.supportingQuote}&rdquo;
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Contradictions */}
            {shared.brief.contradictions.length > 0 && (
              <section className="rounded-2xl border border-[#DC5555]/30 bg-white p-6 space-y-3 shadow-sm">
                <h2 className="flex items-center gap-2 text-base font-semibold text-[#DC5555]">
                  <AlertTriangle className="h-4 w-4" />
                  Contradictions Found
                </h2>
                {shared.brief.contradictions.map((c) => {
                  const status = c.resolutionStatus ?? 'open';
                  return (
                    <div
                      key={c.id}
                      className={`rounded-xl border p-3.5 space-y-1.5 ${
                        status === 'resolved'
                          ? 'border-[#16A34A]/30 bg-[#F0FDF4]'
                          : status === 'pending_client'
                          ? 'border-[#3978E8]/30 bg-[#EFF6FF]'
                          : 'border-[#DC5555]/25 bg-[#DC5555]/5'
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-[#172554]">
                          {c.conflictingStatements[0]} vs. {c.conflictingStatements[1]}
                        </p>
                        {status !== 'open' && (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                              status === 'resolved'
                                ? 'bg-[#16A34A]/15 text-[#15803D]'
                                : 'bg-[#3978E8]/15 text-[#1D4ED8]'
                            }`}
                          >
                            {status === 'resolved' ? 'Resolved' : 'Pending Client'}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#64748B]">{c.whyConflict}</p>
                      {c.resolutionChoice && (
                        <p className="text-xs font-semibold text-[#15803D]">
                          Decision: {c.resolutionChoice}
                        </p>
                      )}
                      <p className="text-xs font-medium text-[#3978E8]">
                        Clarification needed: {c.clarificationNeeded}
                      </p>
                    </div>
                  );
                })}
              </section>
            )}

            {/* Ambiguities & Missing Decisions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-3 shadow-sm">
                <h2 className="text-base font-semibold text-[#172554]">Ambiguities</h2>
                {shared.brief.ambiguities.map((a) => (
                  <div key={a.id} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-1">
                    <p className="text-sm font-semibold text-[#D99A32]">&ldquo;{a.originalPhrase}&rdquo;</p>
                    <p className="text-xs text-[#64748B]">{a.whyAmbiguous}</p>
                  </div>
                ))}
              </section>

              <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-3 shadow-sm">
                <h2 className="flex items-center gap-2 text-base font-semibold text-[#172554]">
                  <FileSearch className="h-4 w-4 text-[#3978E8]" />
                  Missing Decisions
                </h2>
                {shared.brief.missingDecisions.map((m) => (
                  <div key={m.id} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-1">
                    <p className="text-sm font-semibold text-[#172554]">{m.missingDecision}</p>
                    <p className="text-xs text-[#64748B]">{m.whyItMatters}</p>
                  </div>
                ))}
              </section>
            </div>

            {/* Dependencies & Risk Radar */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-3 shadow-sm">
                <h2 className="flex items-center gap-2 text-base font-semibold text-[#172554]">
                  <GitBranch className="h-4 w-4 text-[#69B9AD]" />
                  Dependencies
                </h2>
                {shared.brief.dependencies.map((d) => (
                  <div key={d.id} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-1">
                    <p className="text-xs font-semibold text-[#172554]">
                      {d.sourceRequirement} &rarr; {d.dependentComponent}{' '}
                      <span className="text-[#64748B] font-normal">({d.dependencyType})</span>
                    </p>
                    <p className="text-xs text-[#64748B]">{d.rationale}</p>
                  </div>
                ))}
              </section>

              <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-3 shadow-sm">
                <h2 className="flex items-center gap-2 text-base font-semibold text-[#172554]">
                  <Radar className="h-4 w-4 text-[#DC5555]" />
                  Scope Risk Radar
                </h2>
                {shared.brief.scopeRisks.map((r) => (
                  <div key={r.id} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-1">
                    <p className="text-xs font-semibold text-[#172554]">{r.title}</p>
                    <p className="text-xs text-[#64748B]">{r.whyItMatters}</p>
                  </div>
                ))}
              </section>
            </div>

            {/* Deliverables */}
            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-3 shadow-sm">
              <h2 className="flex items-center gap-2 text-base font-semibold text-[#172554]">
                <ListChecks className="h-4 w-4 text-[#3978E8]" />
                Deliverables Checklist
              </h2>
              <div className="space-y-2.5">
                {shared.brief.deliverables.map((d) => (
                  <div key={d.id} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className={`text-sm font-semibold ${d.completed ? 'line-through text-[#94A3B8]' : 'text-[#172554]'}`}>
                        {d.completed ? '☑ ' : '☐ '}
                        {d.title}
                      </span>
                      <span className="rounded-md bg-white border border-[#E2E8F0] px-2 py-0.5 text-[11px] text-[#64748B]">
                        {d.classification} · {d.approvalState}
                      </span>
                    </div>
                    <p className="text-xs text-[#64748B]">{d.description}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Client Questions */}
            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-3 shadow-sm">
              <h2 className="flex items-center gap-2 text-base font-semibold text-[#172554]">
                <HelpCircle className="h-4 w-4 text-[#3978E8]" />
                Client Clarification Questions
              </h2>
              <div className="space-y-2.5">
                {shared.brief.clientQuestions.map((q) => (
                  <div key={q.id} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-1">
                    <p className="text-[11px] font-semibold uppercase text-[#3978E8]">
                      {q.priority.replace('_', ' ')} · {q.relatedTopic}
                    </p>
                    <p className="text-sm font-medium text-[#172554]">{q.question}</p>
                    {q.clientAnswer && (
                      <p className="text-xs font-medium text-[#16A34A]">Answer: {q.clientAnswer}</p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

function MiniStat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">{label}</div>
      <div className={`text-lg font-bold ${color}`}>{value}</div>
    </div>
  );
}
