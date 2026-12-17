import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Download,
  AlertTriangle,
  HelpCircle,
  Layers,
  MessageSquare,
  Pencil,
  Play,
  Quote,
  Radar,
  RotateCcw,
  Scale,
  ShieldCheck,
  Sparkles,
  FileSearch,
  GitBranch,
  ListChecks,
  XCircle,
  Info,
} from 'lucide-react';
import type {
  AskBriefReadyResponse,
  PipelineStageStatus,
  ProjectBrief,
  ScopeComparisonResult,
} from '@briefready/shared';
import { EXAMPLE_PRESETS, DEMO_EXAMPLE_BRIEF } from '../data/examplePresets.js';

interface AnalysisWorkspaceProps {
  initialBrief: ProjectBrief | null;
  backendHealthy: boolean | null;
  onBackToLanding: () => void;
}

type DashboardTab =
  | 'overview'
  | 'requirements'
  | 'ambiguities'
  | 'missing'
  | 'contradictions'
  | 'dependencies'
  | 'deliverables'
  | 'questions'
  | 'ask'
  | 'compare';

const TABS: { id: DashboardTab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'requirements', label: 'Requirements' },
  { id: 'ambiguities', label: 'Ambiguities' },
  { id: 'missing', label: 'Missing' },
  { id: 'contradictions', label: 'Contradictions' },
  { id: 'dependencies', label: 'Dependencies' },
  { id: 'deliverables', label: 'Deliverables' },
  { id: 'questions', label: 'Questions' },
  { id: 'ask', label: 'Ask BriefReady' },
  { id: 'compare', label: 'Scope Compare' },
];

const PIPELINE_STAGES = [
  '1. Request Understanding',
  '2. Requirement Extraction',
  '3. Ambiguity Intelligence',
  '4. Missing Decisions',
  '5. Contradiction Validation',
  '6. Dependency Mapping',
  '7. Client Questions',
  '8. Deliverables & Criteria',
  '9. Evidence Gate & Brief Synthesis',
];

export default function AnalysisWorkspace({
  initialBrief,
  backendHealthy,
  onBackToLanding,
}: AnalysisWorkspaceProps) {
  const [requestText, setRequestText] = useState<string>(
    initialBrief?.originalRequest ?? EXAMPLE_PRESETS[0].text
  );
  const [brief, setBrief] = useState<ProjectBrief | null>(() => {
    if (initialBrief) return initialBrief;
    try {
      const saved = localStorage.getItem('briefready_saved_brief');
      return saved ? (JSON.parse(saved) as ProjectBrief) : null;
    } catch {
      return null;
    }
  });
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentStageIndex, setCurrentStageIndex] = useState<number>(-1);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [highlightedQuote, setHighlightedQuote] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [editingSummary, setEditingSummary] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [askInput, setAskInput] = useState('');
  const [askLoading, setAskLoading] = useState(false);
  const [askResponse, setAskResponse] = useState<AskBriefReadyResponse | null>(null);
  const [askError, setAskError] = useState<string | null>(null);
  const [updatedRequestText, setUpdatedRequestText] = useState('');
  const [compareLoading, setCompareLoading] = useState(false);
  const [compareResult, setCompareResult] = useState<ScopeComparisonResult | null>(null);
  const [compareError, setCompareError] = useState<string | null>(null);

  useEffect(() => {
    try {
      if (brief) {
        localStorage.setItem('briefready_saved_brief', JSON.stringify(brief));
      } else {
        localStorage.removeItem('briefready_saved_brief');
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [brief]);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  const handleLocateQuote = (quote: string) => {
    setHighlightedQuote(quote);
    const el = textareaRef.current;
    if (!el || !brief) return;

    const idx = brief.originalRequest.toLowerCase().indexOf(quote.toLowerCase());
    if (idx !== -1) {
      el.focus();
      el.setSelectionRange(idx, idx + quote.length);
    }
  };

  const handleAnalyze = async () => {
    if (requestText.trim().length < 10) {
      setErrorMessage('Please enter at least 10 characters of a client request.');
      return;
    }

    setErrorMessage(null);
    setIsAnalyzing(true);
    setCurrentStageIndex(0);

    try {
      const response = await fetch('/api/analyze?stream=true', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestText }),
      });

      if (response.status === 404) {
        setErrorMessage(
          'Analysis endpoint (/api/analyze) is not available.'
        );
        return;
      }

      if (!response.ok) {
        const errBody = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error || `Analysis failed (HTTP ${response.status})`);
      }

      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('text/event-stream') && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const events = buffer.split('\n\n');
          buffer = events.pop() ?? '';

          for (const rawEvent of events) {
            const eventLine = rawEvent.match(/^event:\s*(.+)$/m)?.[1];
            const dataLine = rawEvent.match(/^data:\s*(.+)$/m)?.[1];
            if (!eventLine || !dataLine) continue;

            if (eventLine === 'stage') {
              const stageStatus = JSON.parse(dataLine) as PipelineStageStatus;
              setCurrentStageIndex(Math.max(0, stageStatus.stageNumber - 1));
            } else if (eventLine === 'complete') {
              const data = JSON.parse(dataLine) as ProjectBrief;
              setBrief(data);
              setActiveTab('overview');
            }
          }
        }
      } else {
        const data = (await response.json()) as ProjectBrief;
        setBrief(data);
        setActiveTab('overview');
      }
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to reach analysis service.'
      );
    } finally {
      setIsAnalyzing(false);
      setCurrentStageIndex(-1);
    }
  };

  const handleLoadExample = () => {
    setRequestText(DEMO_EXAMPLE_BRIEF.originalRequest);
    setBrief(structuredClone(DEMO_EXAMPLE_BRIEF));
    setErrorMessage(null);
    setHighlightedQuote(null);
    setActiveTab('overview');
  };

  const handleReset = () => {
    setRequestText('');
    setBrief(null);
    setErrorMessage(null);
    setHighlightedQuote(null);
  };

  const toggleDeliverableApproval = (id: string, state: 'approved' | 'rejected') => {
    if (!brief) return;
    setBrief({
      ...brief,
      deliverables: brief.deliverables.map((d) =>
        d.id === id ? { ...d, approvalState: d.approvalState === state ? 'pending' : state } : d
      ),
    });
  };

  const toggleDeliverableComplete = (id: string) => {
    if (!brief) return;
    setBrief({
      ...brief,
      deliverables: brief.deliverables.map((d) =>
        d.id === id ? { ...d, completed: !d.completed } : d
      ),
    });
  };

  const toggleAmbiguityResolved = (id: string) => {
    if (!brief) return;
    setBrief({
      ...brief,
      ambiguities: brief.ambiguities.map((a) =>
        a.id === id ? { ...a, resolved: !a.resolved } : a
      ),
    });
  };

  const handleExportJson = () => {
    if (!brief) return;
    const blob = new Blob([JSON.stringify(brief, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `briefready-${brief.id.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const updateSummary = (summary: string) => {
    if (!brief) return;
    setBrief({ ...brief, overview: { ...brief.overview, summary } });
  };

  const updateQuestionText = (id: string, question: string) => {
    if (!brief) return;
    setBrief({
      ...brief,
      clientQuestions: brief.clientQuestions.map((q) =>
        q.id === id ? { ...q, question } : q
      ),
    });
  };

  const handleAskBriefReady = async (questionOverride?: string) => {
    if (!brief) return;
    const question = (questionOverride ?? askInput).trim();
    if (question.length < 2) return;
    if (questionOverride) setAskInput(questionOverride);

    setAskLoading(true);
    setAskError(null);
    try {
      const res = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brief, question }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || `Request failed (HTTP ${res.status})`);
      }
      setAskResponse((await res.json()) as AskBriefReadyResponse);
    } catch (err: unknown) {
      setAskError(err instanceof Error ? err.message : 'Unable to query Ask BriefReady');
    } finally {
      setAskLoading(false);
    }
  };

  const handleCompareScopes = async () => {
    if (!brief || updatedRequestText.trim().length < 10) {
      setCompareError('Enter at least 10 characters for the updated client request.');
      return;
    }
    setCompareLoading(true);
    setCompareError(null);
    try {
      const res = await fetch('/api/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          originalRequest: brief.originalRequest,
          updatedRequest: updatedRequestText,
        }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || `Comparison failed (HTTP ${res.status})`);
      }
      setCompareResult((await res.json()) as ScopeComparisonResult);
    } catch (err: unknown) {
      setCompareError(err instanceof Error ? err.message : 'Scope comparison failed');
    } finally {
      setCompareLoading(false);
    }
  };

  const formatBriefMarkdown = (b: ProjectBrief) => {
    const lines = [
      `# ${b.overview.title}`,
      '',
      `## 1. Overview`,
      b.overview.summary,
      '',
      `## 2. Confirmed Requirements (Quote-Backed)`,
      ...b.requirements.map(
        (r) => `- **${r.id}** [${r.evidenceStatus}]: ${r.description} (Quote: "${r.supportingQuote}")`
      ),
      '',
      `## 3. Ambiguities`,
      ...b.ambiguities.map((a) => `- **${a.id}** ("${a.originalPhrase}"): ${a.whyAmbiguous}`),
      '',
      `## 4. Missing Decisions`,
      ...b.missingDecisions.map((m) => `- **${m.missingDecision}**: ${m.whyItMatters}`),
      '',
      `## 5. Contradictions`,
      ...b.contradictions.map(
        (c) => `- **${c.id}**: ${c.conflictingStatements.join(' vs. ')} — ${c.whyConflict}`
      ),
      '',
      `## 6. Deliverables`,
      ...b.deliverables.map(
        (d) => `- [${d.completed ? 'x' : ' '}] **${d.title}** (${d.classification}, ${d.approvalState})`
      ),
      '',
      `## 7. Client Questions`,
      ...b.clientQuestions.map((q, i) => `${i + 1}. [${q.priority}] ${q.question}`),
      '',
      `## 8. Original Client Request`,
      `> ${b.originalRequest}`,
    ];
    return lines.join('\n');
  };

  return (
    <div className="min-h-screen bg-[#06080f] text-slate-100 flex flex-col selection:bg-[#243eea]/40">
      {/* Top Workspace Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#06080f]/90 backdrop-blur-xl px-4 sm:px-6 py-3">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={onBackToLanding}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#c3d9ff] hover:text-white hover:border-white/30 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Home
            </motion.button>
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#243eea] to-indigo-600 text-white shadow-md shadow-[#243eea]/30">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <span className="font-semibold tracking-tight text-white">BriefReady</span>
              <span className="hidden sm:inline-block rounded-md border border-[#eaff4f]/25 bg-[#eaff4f]/10 px-2 py-0.5 text-[11px] font-medium text-[#eaff4f]">
                Workspace
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs ${
                backendHealthy
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-slate-700 bg-slate-900 text-slate-400'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  backendHealthy ? 'bg-emerald-400' : 'bg-slate-500'
                }`}
              />
              {backendHealthy ? 'API Connected' : 'API Offline / Preview'}
            </span>

            {brief && (
              <>
                <button
                  onClick={handleExportJson}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export JSON
                </button>
                <button
                  onClick={() => handleCopy(formatBriefMarkdown(brief), 'full-brief')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 transition-colors"
                >
                  {copiedKey === 'full-brief' ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copied Brief
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Full Brief
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Split-Screen Content */}
      <div className="mx-auto w-full max-w-[1600px] flex-1 grid grid-cols-1 lg:grid-cols-12 gap-0">
        {/* Left Panel: Original Request Editor */}
        <section className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-slate-800 p-5 sm:p-6 flex flex-col gap-4 bg-slate-950">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-200">
                Original Client Request
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Preserved verbatim — edits to brief items never alter this source text.
              </p>
            </div>
            <span className="font-mono text-xs text-slate-400">
              {requestText.length.toLocaleString()} / 20,000
            </span>
          </div>

          {/* Example Presets */}
          <div className="flex flex-wrap gap-1.5">
            {EXAMPLE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                onClick={() => {
                  setRequestText(preset.text);
                  setErrorMessage(null);
                }}
                className="rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-1 text-xs text-slate-300 hover:border-indigo-500/40 hover:text-white transition-colors"
                title={preset.tag}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {highlightedQuote && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 text-xs text-indigo-200">
              <div className="flex items-center gap-2 truncate">
                <Quote className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
                <span className="truncate">
                  Highlighted quote: &ldquo;{highlightedQuote}&rdquo;
                </span>
              </div>
              <button
                onClick={() => setHighlightedQuote(null)}
                className="text-indigo-300 hover:text-white shrink-0"
              >
                Clear
              </button>
            </div>
          )}

          <textarea
            ref={textareaRef}
            value={requestText}
            onChange={(e) => setRequestText(e.target.value)}
            maxLength={20000}
            placeholder="Paste the client's email, chat message, or project request here..."
            className="w-full flex-1 min-h-[260px] lg:min-h-[380px] resize-none rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-sm text-slate-200 placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none leading-relaxed font-mono"
          />

          {errorMessage && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200 flex items-start gap-2">
              <Info className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleAnalyze}
              disabled={isAnalyzing}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#243eea] to-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#243eea]/30 hover:brightness-110 disabled:opacity-50 transition-all"
            >
              <Play className="h-4 w-4" />
              {isAnalyzing ? 'Analyzing...' : 'Analyze Request'}
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleLoadExample}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#eaff4f]/30 bg-[#eaff4f]/10 px-3.5 py-2.5 text-xs font-semibold text-[#eaff4f] hover:bg-[#eaff4f]/20 transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Load Example Analysis
            </motion.button>

            <button
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-xs font-medium text-slate-300 hover:text-white hover:border-white/25 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </section>

        {/* Right Panel: Processing Status & Analysis Dashboard */}
        <section className="lg:col-span-7 p-5 sm:p-6 flex flex-col gap-5 bg-slate-900/20 overflow-y-auto">
          {isAnalyzing && (
            <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/5 p-5 space-y-3">
              <div className="flex items-center justify-between text-sm font-medium text-indigo-300">
                <span>Running Multi-Stage Intelligence Pipeline</span>
                <span className="font-mono text-xs">
                  Stage {Math.max(1, currentStageIndex + 1)} / {PIPELINE_STAGES.length}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {PIPELINE_STAGES.map((stage, idx) => (
                  <div
                    key={stage}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs ${
                      idx <= currentStageIndex
                        ? 'border-indigo-500/40 bg-indigo-500/15 text-indigo-200'
                        : 'border-slate-800 bg-slate-900/50 text-slate-500'
                    }`}
                  >
                    {stage}
                  </div>
                ))}
              </div>
            </div>
          )}

          {!brief ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center rounded-2xl border border-dashed border-slate-800 bg-slate-950/40 p-10">
              <div className="h-12 w-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-center text-indigo-400 mb-4">
                <Layers className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-semibold text-white">No Brief Analyzed Yet</h3>
              <p className="mt-2 max-w-md text-sm text-slate-400">
                Paste a client request on the left and click <strong>Analyze Request</strong>, or
                load our interactive example to inspect confirmed requirements, ambiguities,
                contradictions, and deliverables.
              </p>
              <button
                onClick={handleLoadExample}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-700 transition-colors"
              >
                <Sparkles className="h-4 w-4 text-indigo-400" />
                Load Interactive Example Brief
              </button>
            </div>
          ) : (
            <>
              {/* Scope Clarity Overview Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <StatCard
                  label="Confirmed Reqs"
                  value={brief.clarityOverview.totalConfirmedRequirements}
                  accent="text-emerald-400"
                />
                <StatCard
                  label="Ambiguities"
                  value={brief.clarityOverview.ambiguitiesDetected}
                  accent="text-amber-400"
                />
                <StatCard
                  label="Missing Info"
                  value={brief.clarityOverview.missingDecisionsCount}
                  accent="text-sky-400"
                />
                <StatCard
                  label="Contradictions"
                  value={brief.clarityOverview.contradictionsFound}
                  accent="text-rose-400"
                />
                <div
                  className="col-span-2 sm:col-span-1 rounded-xl border border-slate-800 bg-slate-950/70 p-3"
                  title={brief.clarityOverview.scoreMethodology}
                >
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">
                    Clarity Index
                  </div>
                  <div className="mt-1 text-xl font-bold text-indigo-400">
                    {brief.clarityOverview.clarityScore}/100
                  </div>
                </div>
              </div>

              {/* Dashboard Tabs with Sliding Pill */}
              <div className="flex flex-wrap gap-1.5 border-b border-white/10 pb-3">
                {TABS.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`relative rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                        isActive ? 'text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="workspaceTabPill"
                          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                          className="absolute inset-0 rounded-xl bg-[#243eea] shadow-md shadow-[#243eea]/30 -z-10"
                        />
                      )}
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Animated Tab Content */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="space-y-4"
                >
                {activeTab === 'overview' && (
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-base font-semibold text-white">
                          {brief.overview.title}
                        </h3>
                        <span className="rounded-md bg-slate-800 px-2.5 py-0.5 text-xs text-slate-300">
                          {brief.understanding.projectCategory} · {brief.understanding.businessDomain}
                        </span>
                      </div>
                      <div className="flex items-start justify-between gap-2">
                        {editingSummary ? (
                          <textarea
                            value={brief.overview.summary}
                            onChange={(e) => updateSummary(e.target.value)}
                            rows={3}
                            className="w-full rounded-lg border border-indigo-500/50 bg-slate-900 p-2.5 text-sm text-slate-200 focus:outline-none"
                          />
                        ) : (
                          <p className="text-sm text-slate-300 leading-relaxed">
                            {brief.overview.summary}
                          </p>
                        )}
                        <button
                          onClick={() => setEditingSummary((v) => !v)}
                          className="shrink-0 rounded-md border border-slate-800 bg-slate-900 p-1.5 text-slate-400 hover:text-white"
                          title={editingSummary ? 'Save summary' : 'Edit summary'}
                        >
                          {editingSummary ? <Check className="h-3.5 w-3.5" /> : <Pencil className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                          Objectives
                        </h4>
                        <ul className="space-y-1.5">
                          {brief.overview.objectives.map((obj) => (
                            <li key={obj} className="text-sm text-slate-300 flex items-start gap-2">
                              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                              <span>{obj}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-800/80">
                        Clarity Index Methodology: {brief.clarityOverview.scoreMethodology}
                      </p>
                    </div>

                    {/* Scope Risk Radar */}
                    <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-5 space-y-3">
                      <div className="flex items-center gap-2 text-sm font-semibold text-white">
                        <Radar className="h-4 w-4 text-rose-400" />
                        Scope Risk Radar
                      </div>
                      <div className="space-y-2.5">
                        {brief.scopeRisks.map((risk) => (
                          <div
                            key={risk.id}
                            className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-medium text-white">{risk.title}</span>
                              <span className="rounded-full bg-rose-500/10 border border-rose-500/25 px-2 py-0.5 text-[11px] uppercase text-rose-300">
                                {risk.riskLevel}
                              </span>
                            </div>
                            <p className="text-xs text-slate-400">{risk.whyItMatters}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'requirements' && (
                  <div className="space-y-3">
                    {brief.requirements.map((req) => (
                      <div
                        key={req.id}
                        className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-slate-400">{req.id}</span>
                            <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                              {req.category}
                            </span>
                          </div>
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" />
                            {req.evidenceStatus}
                          </span>
                        </div>
                        <p className="text-sm text-slate-200">{req.description}</p>
                        <button
                          onClick={() => handleLocateQuote(req.supportingQuote)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs text-indigo-300 hover:border-indigo-500/40 transition-colors text-left"
                        >
                          <Quote className="h-3 w-3 shrink-0" />
                          <span>&ldquo;{req.supportingQuote}&rdquo;</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === 'ambiguities' && (
                  <div className="space-y-3">
                    {brief.ambiguities.map((amb) => (
                      <div
                        key={amb.id}
                        className={`rounded-xl border p-4 space-y-2.5 ${
                          amb.resolved
                            ? 'border-emerald-500/30 bg-emerald-500/5'
                            : 'border-slate-800 bg-slate-950/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-amber-300">
                            &ldquo;{amb.originalPhrase}&rdquo;
                          </span>
                          <button
                            onClick={() => toggleAmbiguityResolved(amb.id)}
                            className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-800"
                          >
                            {amb.resolved ? 'Resolved ✓' : 'Mark Resolved'}
                          </button>
                        </div>
                        <p className="text-xs text-slate-300">{amb.whyAmbiguous}</p>
                        <div>
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            Possible Interpretations (Not Confirmed)
                          </span>
                          <ul className="mt-1 list-disc list-inside space-y-1 text-xs text-slate-400">
                            {amb.possibleInterpretations.map((interp) => (
                              <li key={interp}>{interp}</li>
                            ))}
                          </ul>
                        </div>
                        <p className="text-xs text-indigo-300">
                          Needed: {amb.informationNeeded}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === 'missing' && (
                  <div className="space-y-3">
                    {brief.missingDecisions.map((m) => (
                      <div
                        key={m.id}
                        className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <FileSearch className="h-4 w-4 text-sky-400" />
                            <span className="text-sm font-semibold text-white">
                              {m.missingDecision}
                            </span>
                          </div>
                          <span className="rounded-full bg-sky-500/10 border border-sky-500/25 px-2 py-0.5 text-[11px] uppercase text-sky-300">
                            {m.priority}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300">{m.whyItMatters}</p>
                        <p className="text-xs text-slate-400">
                          <strong>Impact if unresolved:</strong> {m.impactIfUnresolved}
                        </p>
                        <p className="text-xs text-indigo-300">
                          <strong>Suggested question:</strong> {m.recommendedQuestion}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === 'contradictions' && (
                  <div className="space-y-3">
                    {brief.contradictions.length === 0 ? (
                      <p className="text-sm text-slate-400">No contradictions detected.</p>
                    ) : (
                      brief.contradictions.map((c) => (
                        <div
                          key={c.id}
                          className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-4 space-y-2.5"
                        >
                          <div className="flex items-center gap-2 text-rose-300 font-semibold text-sm">
                            <AlertTriangle className="h-4 w-4" />
                            <span>
                              {c.conflictingStatements[0]} vs. {c.conflictingStatements[1]}
                            </span>
                          </div>
                          <p className="text-xs text-slate-300">{c.whyConflict}</p>
                          <div className="flex flex-wrap gap-2">
                            {c.sourceQuotes.map((q) => (
                              <button
                                key={q}
                                onClick={() => handleLocateQuote(q)}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-500/25 bg-slate-950/60 px-2.5 py-1 text-xs text-rose-200 hover:border-rose-400"
                              >
                                <Quote className="h-3 w-3" />
                                &ldquo;{q}&rdquo;
                              </button>
                            ))}
                          </div>
                          <p className="text-xs text-indigo-300">
                            Clarification needed: {c.clarificationNeeded}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {activeTab === 'dependencies' && (
                  <div className="space-y-3">
                    {brief.dependencies.map((dep) => (
                      <div
                        key={dep.id}
                        className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-sm font-medium text-white">
                            <GitBranch className="h-4 w-4 text-indigo-400" />
                            <span>
                              {dep.sourceRequirement} &rarr; {dep.dependentComponent}
                            </span>
                          </div>
                          <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                            {dep.dependencyType}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400">{dep.rationale}</p>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === 'deliverables' && (
                  <div className="space-y-3">
                    {brief.deliverables.map((del) => (
                      <div
                        key={del.id}
                        className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={del.completed}
                              onChange={() => toggleDeliverableComplete(del.id)}
                              className="h-4 w-4 rounded border-slate-700 bg-slate-900 text-indigo-600"
                            />
                            <span
                              className={`text-sm font-semibold ${
                                del.completed ? 'line-through text-slate-500' : 'text-white'
                              }`}
                            >
                              {del.title}
                            </span>
                            <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                              {del.classification}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => toggleDeliverableApproval(del.id, 'approved')}
                              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs border ${
                                del.approvalState === 'approved'
                                  ? 'border-emerald-500 bg-emerald-500/20 text-emerald-200'
                                  : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-white'
                              }`}
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              Approve
                            </button>
                            <button
                              onClick={() => toggleDeliverableApproval(del.id, 'rejected')}
                              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs border ${
                                del.approvalState === 'rejected'
                                  ? 'border-rose-500 bg-rose-500/20 text-rose-200'
                                  : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-white'
                              }`}
                            >
                              <XCircle className="h-3 w-3" />
                              Reject
                            </button>
                          </div>
                        </div>

                        <p className="text-xs text-slate-400">{del.description}</p>

                        {del.acceptanceCriteria.length > 0 && (
                          <div className="pt-1 space-y-1">
                            <div className="flex items-center gap-1 text-[11px] uppercase tracking-wider text-slate-400">
                              <ListChecks className="h-3.5 w-3.5" />
                              Acceptance Criteria
                            </div>
                            {del.acceptanceCriteria.map((ac) => (
                              <p key={ac.id} className="text-xs text-slate-300 pl-4">
                                • {ac.criterion}{' '}
                                {ac.isProposed && (
                                  <span className="text-amber-400">(Proposed)</span>
                                )}
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === 'questions' && (
                  <div className="space-y-3">
                    {brief.clientQuestions.map((q) => (
                      <div
                        key={q.id}
                        className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-300">
                            <HelpCircle className="h-3.5 w-3.5" />
                            {q.priority.replace('_', ' ')} · {q.relatedTopic}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() =>
                                setEditingQuestionId(editingQuestionId === q.id ? null : q.id)
                              }
                              className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300 hover:text-white"
                            >
                              {editingQuestionId === q.id ? 'Done' : 'Edit'}
                            </button>
                            <button
                              onClick={() => handleCopy(q.question, q.id)}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300 hover:text-white"
                            >
                              {copiedKey === q.id ? 'Copied' : 'Copy'}
                            </button>
                          </div>
                        </div>
                        {editingQuestionId === q.id ? (
                          <textarea
                            value={q.question}
                            onChange={(e) => updateQuestionText(q.id, e.target.value)}
                            rows={2}
                            className="w-full rounded-lg border border-indigo-500/50 bg-slate-900 p-2 text-sm text-slate-100 focus:outline-none"
                          />
                        ) : (
                          <p className="text-sm text-slate-100">{q.question}</p>
                        )}
                        <p className="text-xs text-slate-400">{q.rationale}</p>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === 'ask' && (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-3">
                      <div className="flex items-center gap-2 text-sm font-semibold text-white">
                        <MessageSquare className="h-4 w-4 text-indigo-400" />
                        Ask BriefReady (Evidence-Grounded Assistant)
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          'What is the biggest unresolved decision?',
                          'Which features were explicitly requested?',
                          'What could cause scope creep?',
                          'What should I ask the client first?',
                        ].map((presetQ) => (
                          <button
                            key={presetQ}
                            onClick={() => handleAskBriefReady(presetQ)}
                            className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 hover:border-indigo-500/40 hover:text-white"
                          >
                            {presetQ}
                          </button>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <input
                          value={askInput}
                          onChange={(e) => setAskInput(e.target.value)}
                          placeholder="Ask a question about this analyzed brief..."
                          className="flex-1 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
                        />
                        <button
                          onClick={() => handleAskBriefReady()}
                          disabled={askLoading}
                          className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
                        >
                          {askLoading ? 'Asking...' : 'Ask'}
                        </button>
                      </div>
                      {askError && <p className="text-xs text-amber-300">{askError}</p>}
                    </div>

                    {askResponse && (
                      <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-3">
                        <p className="text-sm text-slate-100 leading-relaxed">{askResponse.answer}</p>
                        {askResponse.evidenceQuotes.length > 0 && (
                          <div className="space-y-1">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                              Direct Evidence Quotes
                            </span>
                            {askResponse.evidenceQuotes.map((eq) => (
                              <p key={eq} className="text-xs text-emerald-200 font-mono">
                                • &ldquo;{eq}&rdquo;
                              </p>
                            ))}
                          </div>
                        )}
                        {askResponse.inferences.length > 0 && (
                          <div className="space-y-1">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                              Analytical Inferences
                            </span>
                            {askResponse.inferences.map((inf) => (
                              <p key={inf} className="text-xs text-amber-200">
                                • {inf}
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'compare' && (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-3">
                      <div className="flex items-center gap-2 text-sm font-semibold text-white">
                        <Scale className="h-4 w-4 text-indigo-400" />
                        Scope Change Comparison
                      </div>
                      <p className="text-xs text-slate-400">
                        Paste an updated client request below to compare it against the original
                        request on the left.
                      </p>
                      <textarea
                        value={updatedRequestText}
                        onChange={(e) => setUpdatedRequestText(e.target.value)}
                        rows={5}
                        placeholder="Paste the updated client message here..."
                        className="w-full rounded-lg border border-slate-800 bg-slate-900 p-3 text-sm text-slate-100 placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none font-mono"
                      />
                      <button
                        onClick={handleCompareScopes}
                        disabled={compareLoading}
                        className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
                      >
                        {compareLoading ? 'Comparing...' : 'Compare Scope Versions'}
                      </button>
                      {compareError && <p className="text-xs text-amber-300">{compareError}</p>}
                    </div>

                    {compareResult && (
                      <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-3">
                        <p className="text-xs text-indigo-300 font-medium">
                          Scope Impact: {compareResult.potentialScopeImpact}
                        </p>
                        {compareResult.newRequirements.length > 0 && (
                          <div>
                            <span className="text-xs font-semibold text-emerald-400">
                              New Requirements
                            </span>
                            <ul className="mt-1 list-disc list-inside text-xs text-slate-300 space-y-0.5">
                              {compareResult.newRequirements.map((r) => (
                                <li key={r}>{r}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {compareResult.removedRequirements.length > 0 && (
                          <div>
                            <span className="text-xs font-semibold text-rose-400">
                              Removed Requirements
                            </span>
                            <ul className="mt-1 list-disc list-inside text-xs text-slate-300 space-y-0.5">
                              {compareResult.removedRequirements.map((r) => (
                                <li key={r}>{r}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {compareResult.modifiedRequirements.length > 0 && (
                          <div>
                            <span className="text-xs font-semibold text-amber-400">
                              Modified Requirements
                            </span>
                            <ul className="mt-1 space-y-1 text-xs text-slate-300">
                              {compareResult.modifiedRequirements.map((m, idx) => (
                                <li key={idx}>
                                  <strong>{m.before}</strong> &rarr; <strong>{m.after}</strong> (
                                  {m.impactNote})
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
                </motion.div>
              </AnimatePresence>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent: string;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
      <div className="text-[11px] uppercase tracking-wider text-slate-400">{label}</div>
      <div className={`mt-1 text-xl font-bold ${accent}`}>{value}</div>
    </div>
  );
}
