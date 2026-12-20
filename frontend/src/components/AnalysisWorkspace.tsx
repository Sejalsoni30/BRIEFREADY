import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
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
  Plus,
  Quote,
  Radar,
  RotateCcw,
  Scale,
  Sparkles,
  Trash2,
  FileSearch,
  GitBranch,
  ListChecks,
  XCircle,
  Info,
} from 'lucide-react';
import BriefReadyLogo from './BriefReadyLogo.js';
import type {
  AskBriefReadyResponse,
  PipelineStageStatus,
  ProjectBrief,
  ScopeComparisonResult,
} from '@briefready/shared';
import { EXAMPLE_PRESETS, DEMO_EXAMPLE_BRIEF } from '../data/examplePresets.js';
import { apiUrl } from '../lib/api.js';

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

const PIPELINE_STAGES: {
  number: number;
  name: string;
  description: string;
}[] = [
  { number: 1, name: '1. Request Understanding', description: 'Category, domain, users & constraints' },
  { number: 2, name: '2. Requirement Extraction', description: 'Quote-backed requirements' },
  { number: 3, name: '3. Ambiguity Intelligence', description: 'Vague terms & interpretations' },
  { number: 4, name: '4. Missing Decisions', description: 'Budget, timeline & scope gaps' },
  { number: 5, name: '5. Contradiction Validation', description: 'Conflicting client statements' },
  { number: 6, name: '6. Dependency Mapping', description: 'Explicit & potential dependencies' },
  { number: 7, name: '7. Client Questions', description: 'Prioritized blocker questions' },
  { number: 8, name: '8. Deliverables & Criteria', description: 'Confirmed vs. proposed checklist' },
  { number: 9, name: '9. Evidence Gate & Synthesis', description: 'Quote verification & brief' },
];

function createInitialStageStatuses(): Record<number, PipelineStageStatus> {
  const initial: Record<number, PipelineStageStatus> = {};
  for (const s of PIPELINE_STAGES) {
    initial[s.number] = {
      stageNumber: s.number,
      stageName: s.name,
      status: 'pending',
    };
  }
  return initial;
}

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
  const [stageStatuses, setStageStatuses] = useState<Record<number, PipelineStageStatus>>(
    createInitialStageStatuses
  );
  const [hasPipelineRun, setHasPipelineRun] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [highlightedQuote, setHighlightedQuote] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [editingSummary, setEditingSummary] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [editingDeliverableId, setEditingDeliverableId] = useState<string | null>(null);
  const [newDeliverableTitle, setNewDeliverableTitle] = useState('');
  const [newDeliverableDesc, setNewDeliverableDesc] = useState('');
  const [newQuestionText, setNewQuestionText] = useState('');
  const [newQuestionTopic, setNewQuestionTopic] = useState('');
  const [newCriterionDrafts, setNewCriterionDrafts] = useState<Record<string, string>>({});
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
    setHighlightedQuote(null);
    setAskResponse(null);
    setAskError(null);
    setCompareResult(null);
    setCompareError(null);
    setIsAnalyzing(true);
    setHasPipelineRun(true);
    setStageStatuses(createInitialStageStatuses());

    try {
      const response = await fetch(apiUrl('/api/analyze?stream=true'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestText }),
      });

      if (response.status === 404) {
        setErrorMessage('Analysis endpoint (/api/analyze) is not available.');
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
              setStageStatuses((prev) => ({
                ...prev,
                [stageStatus.stageNumber]: stageStatus,
              }));
            } else if (eventLine === 'error') {
              const errPayload = JSON.parse(dataLine) as { error?: string };
              throw new Error(errPayload.error || 'Pipeline stage failed');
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
    }
  };

  const handleLoadExample = () => {
    setRequestText(DEMO_EXAMPLE_BRIEF.originalRequest);
    setBrief(structuredClone(DEMO_EXAMPLE_BRIEF));
    setErrorMessage(null);
    setHighlightedQuote(null);
    setAskResponse(null);
    setAskError(null);
    setCompareResult(null);
    setCompareError(null);
    setUpdatedRequestText('');
    setHasPipelineRun(false);
    setActiveTab('overview');
  };

  const handleReset = () => {
    setRequestText('');
    setBrief(null);
    setErrorMessage(null);
    setHighlightedQuote(null);
    setAskResponse(null);
    setAskError(null);
    setCompareResult(null);
    setCompareError(null);
    setUpdatedRequestText('');
    setHasPipelineRun(false);
    setStageStatuses(createInitialStageStatuses());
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

  const addDeliverable = () => {
    if (!brief || !newDeliverableTitle.trim()) return;
    const nextId = `DEL-${brief.deliverables.length + 1}`;
    setBrief({
      ...brief,
      deliverables: [
        ...brief.deliverables,
        {
          id: nextId,
          title: newDeliverableTitle.trim(),
          description: newDeliverableDesc.trim() || 'User-added deliverable.',
          classification: 'proposed',
          approvalState: 'pending',
          completed: false,
          acceptanceCriteria: [],
        },
      ],
    });
    setNewDeliverableTitle('');
    setNewDeliverableDesc('');
  };

  const updateDeliverable = (id: string, title: string, description: string) => {
    if (!brief) return;
    setBrief({
      ...brief,
      deliverables: brief.deliverables.map((d) =>
        d.id === id ? { ...d, title, description } : d
      ),
    });
  };

  const removeDeliverable = (id: string) => {
    if (!brief) return;
    setBrief({
      ...brief,
      deliverables: brief.deliverables.filter((d) => d.id !== id),
    });
  };

  const addQuestion = () => {
    if (!brief || !newQuestionText.trim()) return;
    const nextId = `Q-${brief.clientQuestions.length + 1}`;
    setBrief({
      ...brief,
      clientQuestions: [
        ...brief.clientQuestions,
        {
          id: nextId,
          question: newQuestionText.trim(),
          priority: 'important_scope',
          rationale: 'Added manually during brief review.',
          relatedTopic: newQuestionTopic.trim() || 'General Scope',
          answered: false,
        },
      ],
    });
    setNewQuestionText('');
    setNewQuestionTopic('');
  };

  const removeQuestion = (id: string) => {
    if (!brief) return;
    setBrief({
      ...brief,
      clientQuestions: brief.clientQuestions.filter((q) => q.id !== id),
    });
  };

  const toggleQuestionAnswered = (id: string) => {
    if (!brief) return;
    setBrief({
      ...brief,
      clientQuestions: brief.clientQuestions.map((q) =>
        q.id === id ? { ...q, answered: !q.answered } : q
      ),
    });
  };

  const addAcceptanceCriterion = (deliverableId: string) => {
    if (!brief) return;
    const text = (newCriterionDrafts[deliverableId] ?? '').trim();
    if (!text) return;
    setBrief({
      ...brief,
      deliverables: brief.deliverables.map((d) =>
        d.id === deliverableId
          ? {
              ...d,
              acceptanceCriteria: [
                ...d.acceptanceCriteria,
                {
                  id: `AC-${d.acceptanceCriteria.length + 1}`,
                  criterion: text,
                  isProposed: true,
                  approved: false,
                },
              ],
            }
          : d
      ),
    });
    setNewCriterionDrafts((prev) => ({ ...prev, [deliverableId]: '' }));
  };

  const removeAcceptanceCriterion = (deliverableId: string, criterionId: string) => {
    if (!brief) return;
    setBrief({
      ...brief,
      deliverables: brief.deliverables.map((d) =>
        d.id === deliverableId
          ? {
              ...d,
              acceptanceCriteria: d.acceptanceCriteria.filter((ac) => ac.id !== criterionId),
            }
          : d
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
      const res = await fetch(apiUrl('/api/ask'), {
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
      const res = await fetch(apiUrl('/api/compare'), {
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
      `## 6. Dependencies`,
      ...b.dependencies.map(
        (dep) => `- [${dep.dependencyType}] **${dep.sourceRequirement}** -> ${dep.dependentComponent} (${dep.rationale})`
      ),
      '',
      `## 7. Scope Risk Radar`,
      ...b.scopeRisks.map(
        (risk) => `- [${risk.riskLevel.toUpperCase()}] **${risk.title}**: ${risk.whyItMatters}`
      ),
      '',
      `## 8. Deliverables`,
      ...b.deliverables.map((d) => {
        const criteria = d.acceptanceCriteria
          .map((ac) => `  - ${ac.criterion}${ac.isProposed ? ' (Proposed)' : ''}`)
          .join('\n');
        return `- [${d.completed ? 'x' : ' '}] **${d.title}** (${d.classification}, ${d.approvalState})${criteria ? `\n${criteria}` : ''}`;
      }),
      '',
      `## 9. Client Questions`,
      ...b.clientQuestions.map(
        (q, i) => `${i + 1}. [${q.priority}] ${q.question}${q.answered ? ' (Answered)' : ''}`
      ),
      '',
      `## 10. Original Client Request`,
      `> ${b.originalRequest}`,
    ];
    return lines.join('\n');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#172554] flex flex-col selection:bg-[#3978E8]/15">
      {/* Top Workspace Header */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/90 backdrop-blur-xl px-4 sm:px-6 py-3">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={onBackToLanding}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#64748B] hover:text-[#172554] hover:border-[#3978E8]/40 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Home
            </motion.button>
            <div className="flex items-center gap-2">
              <BriefReadyLogo size="sm" />
              <span className="font-semibold tracking-tight text-[#172554]">BriefReady</span>
              <span className="hidden sm:inline-block rounded-md border border-[#69B9AD]/40 bg-[#69B9AD]/10 px-2 py-0.5 text-[11px] font-medium text-[#172554]">
                Workspace
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                backendHealthy
                  ? 'border-[#16A34A]/30 bg-[#16A34A]/10 text-[#16A34A]'
                  : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  backendHealthy ? 'bg-[#16A34A]' : 'bg-[#64748B]'
                }`}
              />
              {backendHealthy ? 'API Connected' : 'API Offline / Preview'}
            </span>

            {brief && (
              <>
                <button
                  onClick={handleExportJson}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#172554] hover:bg-[#F8FAFC] transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export JSON
                </button>
                <button
                  onClick={() => handleCopy(formatBriefMarkdown(brief), 'full-brief')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#3978E8] px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-[#2d68d4] transition-colors"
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
        <section className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-[#E2E8F0] p-5 sm:p-6 flex flex-col gap-4 bg-white">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#172554]">
                Original Client Request
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Preserved verbatim — edits to brief items never alter this source text.
              </p>
            </div>
            <span className="font-mono text-xs text-[#64748B]">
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
                className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-[#64748B] hover:border-[#3978E8]/40 hover:text-[#172554] transition-colors"
                title={preset.tag}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {highlightedQuote && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#3978E8]/30 bg-[#3978E8]/10 px-3 py-2 text-xs text-[#172554]">
              <div className="flex items-center gap-2 truncate">
                <Quote className="h-3.5 w-3.5 shrink-0 text-[#3978E8]" />
                <span className="truncate font-medium">
                  Highlighted quote: &ldquo;{highlightedQuote}&rdquo;
                </span>
              </div>
              <button
                onClick={() => setHighlightedQuote(null)}
                className="text-[#3978E8] hover:underline shrink-0 font-semibold"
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
            className="w-full flex-1 min-h-[260px] lg:min-h-[380px] resize-none rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm text-[#172554] placeholder:text-[#94A3B8] focus:border-[#3978E8] focus:bg-white focus:outline-none leading-relaxed font-mono transition-colors"
          />

          {errorMessage && (
            <div className="rounded-xl border border-[#D99A32]/35 bg-[#D99A32]/10 p-3 text-xs text-[#172554] flex items-start gap-2">
              <Info className="h-4 w-4 text-[#D99A32] shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              onClick={handleAnalyze}
              disabled={isAnalyzing}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#3978E8] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#2d68d4] disabled:opacity-50 transition-all"
            >
              <Play className="h-4 w-4" />
              {isAnalyzing ? 'Analyzing...' : 'Analyze Request'}
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              onClick={handleLoadExample}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#69B9AD]/40 bg-[#69B9AD]/10 px-3.5 py-2.5 text-xs font-semibold text-[#172554] hover:bg-[#69B9AD]/20 transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#3978E8]" />
              Load Example Analysis
            </motion.button>

            <button
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2.5 text-xs font-medium text-[#64748B] hover:text-[#172554] hover:bg-[#F8FAFC] transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </section>

        {/* Right Panel: Processing Status & Analysis Dashboard */}
        <section className="lg:col-span-7 p-5 sm:p-6 flex flex-col gap-5 bg-[#F8FAFC] overflow-y-auto">
          {(isAnalyzing || hasPipelineRun) && (
            <div className="rounded-2xl border border-[#3978E8]/30 bg-white p-5 space-y-3 shadow-sm">
              <div className="flex items-center justify-between text-sm font-semibold text-[#172554]">
                <span>9-Stage Intelligence Pipeline Execution</span>
                <span className="font-mono text-xs text-[#3978E8]">
                  {Object.values(stageStatuses).filter((s) => s.status === 'completed' || s.status === 'needs_review').length} / 9 Completed
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {PIPELINE_STAGES.map((stage) => {
                  const st = stageStatuses[stage.number]?.status ?? 'pending';
                  const durationMs = stageStatuses[stage.number]?.durationMs;
                  const badgeStyle =
                    st === 'completed'
                      ? 'border-[#16A34A]/35 bg-[#16A34A]/10 text-[#16A34A]'
                      : st === 'needs_review'
                      ? 'border-[#D99A32]/35 bg-[#D99A32]/10 text-[#D99A32]'
                      : st === 'failed'
                      ? 'border-[#DC5555]/35 bg-[#DC5555]/10 text-[#DC5555]'
                      : st === 'running'
                      ? 'border-[#3978E8]/40 bg-[#3978E8]/10 text-[#3978E8]'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]';
                  return (
                    <div
                      key={stage.number}
                      className={`rounded-xl border p-2.5 space-y-1 ${badgeStyle}`}
                    >
                      <div className="flex items-center justify-between gap-1 text-xs font-semibold">
                        <span className="truncate">{stage.name}</span>
                        <span className="uppercase text-[10px] shrink-0">
                          {st.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-[11px] opacity-80 truncate">{stage.description}</p>
                      {typeof durationMs === 'number' && (
                        <p className="font-mono text-[10px] opacity-75">{durationMs} ms</p>
                      )}
                    </div>
                  );
                })}
              </div>
              {errorMessage && !isAnalyzing && (
                <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#E2E8F0]">
                  <span className="text-xs text-[#DC5555] font-medium">{errorMessage}</span>
                  <button
                    onClick={handleAnalyze}
                    className="shrink-0 rounded-lg bg-[#3978E8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2d68d4]"
                  >
                    Retry Analysis
                  </button>
                </div>
              )}
            </div>
          )}

          {!brief ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center rounded-2xl border border-dashed border-[#E2E8F0] bg-white p-10">
              <div className="h-12 w-12 rounded-2xl bg-[#3978E8]/10 border border-[#3978E8]/20 flex items-center justify-center text-[#3978E8] mb-4">
                <Layers className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-semibold text-[#172554]">No Brief Analyzed Yet</h3>
              <p className="mt-2 max-w-md text-sm text-[#64748B]">
                Paste a client request on the left and click <strong>Analyze Request</strong>, or
                load our interactive example to inspect confirmed requirements, ambiguities,
                contradictions, and deliverables.
              </p>
              <button
                onClick={handleLoadExample}
                className="mt-6 inline-flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-sm font-semibold text-[#172554] hover:border-[#3978E8]/40 hover:bg-white transition-colors"
              >
                <Sparkles className="h-4 w-4 text-[#3978E8]" />
                Load Interactive Example Brief
              </button>
            </div>
          ) : (
            <>
              {/* Scope Clarity Overview Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <StatCard
                  label="Confirmed Reqs"
                  value={brief.requirements.filter((r) => r.evidenceStatus === 'confirmed').length}
                  accent="text-[#16A34A]"
                />
                <StatCard
                  label="Ambiguities"
                  value={brief.ambiguities.filter((a) => !a.resolved).length}
                  accent="text-[#D99A32]"
                />
                <StatCard
                  label="Missing Info"
                  value={brief.missingDecisions.length}
                  accent="text-[#3978E8]"
                />
                <StatCard
                  label="Contradictions"
                  value={brief.contradictions.length}
                  accent="text-[#DC5555]"
                />
                <div
                  className="col-span-2 sm:col-span-1 rounded-xl border border-[#E2E8F0] bg-white p-3 shadow-sm"
                  title={brief.clarityOverview.scoreMethodology}
                >
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Clarity Index
                  </div>
                  <div className="mt-1 text-xl font-bold text-[#3978E8]">
                    {brief.clarityOverview.clarityScore}/100
                  </div>
                </div>
              </div>

              {/* Dashboard Tabs with Sliding Pill */}
              <div className="relative z-0 flex flex-wrap gap-1.5 border-b border-[#E2E8F0] pb-3">
                {TABS.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`relative rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                        isActive ? 'text-white' : 'text-[#64748B] hover:text-[#172554]'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="workspaceTabPill"
                          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                          className="absolute inset-0 z-0 rounded-xl bg-[#3978E8] shadow-sm"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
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
                      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-3 shadow-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-base font-semibold text-[#172554]">
                            {brief.overview.title}
                          </h3>
                          <span className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-xs font-medium text-[#64748B]">
                            {brief.understanding.projectCategory} ·{' '}
                            {brief.understanding.businessDomain}
                          </span>
                        </div>
                        <div className="flex items-start justify-between gap-2">
                          {editingSummary ? (
                            <textarea
                              value={brief.overview.summary}
                              onChange={(e) => updateSummary(e.target.value)}
                              rows={3}
                              className="w-full rounded-lg border border-[#3978E8] bg-[#F8FAFC] p-2.5 text-sm text-[#172554] focus:outline-none"
                            />
                          ) : (
                            <p className="text-sm text-[#64748B] leading-relaxed">
                              {brief.overview.summary}
                            </p>
                          )}
                          <button
                            onClick={() => setEditingSummary((v) => !v)}
                            className="shrink-0 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1.5 text-[#64748B] hover:text-[#172554]"
                            title={editingSummary ? 'Save summary' : 'Edit summary'}
                          >
                            {editingSummary ? (
                              <Check className="h-3.5 w-3.5 text-[#16A34A]" />
                            ) : (
                              <Pencil className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                        <div>
                          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-2">
                            Objectives
                          </h4>
                          <ul className="space-y-1.5">
                            {brief.overview.objectives.map((obj) => (
                              <li
                                key={obj}
                                className="text-sm text-[#172554] flex items-start gap-2"
                              >
                                <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0 mt-0.5" />
                                <span>{obj}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <p className="text-[11px] text-[#64748B] pt-2 border-t border-[#E2E8F0]">
                          Clarity Index Methodology: {brief.clarityOverview.scoreMethodology}
                        </p>
                      </div>

                      {/* Evidence Validation Gate Report */}
                      <div
                        className={`rounded-2xl border p-4 space-y-2 shadow-sm ${
                          brief.validationReport.needsReview
                            ? 'border-[#D99A32]/35 bg-[#D99A32]/5'
                            : 'border-[#16A34A]/30 bg-[#16A34A]/5'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#172554]">
                            {brief.validationReport.needsReview ? (
                              <AlertTriangle className="h-4 w-4 text-[#D99A32]" />
                            ) : (
                              <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                            )}
                            Evidence Validation Gate
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                              brief.validationReport.needsReview
                                ? 'border-[#D99A32]/40 bg-white text-[#D99A32]'
                                : 'border-[#16A34A]/35 bg-white text-[#16A34A]'
                            }`}
                          >
                            {brief.validationReport.needsReview
                              ? 'Needs Human Review'
                              : 'All Quotes Verified'}
                          </span>
                        </div>
                        <p className="text-xs text-[#64748B]">
                          {brief.requirements.filter((r) => r.quoteVerified).length} of{' '}
                          {brief.requirements.length} extracted requirement(s) verified verbatim
                          against the original client request.
                          {brief.contradictions.length > 0
                            ? ` ${brief.contradictions.length} contradiction(s) require client clarification.`
                            : ''}
                        </p>
                        {brief.validationReport.issues.length > 0 && (
                          <ul className="list-disc list-inside space-y-1 text-xs text-[#64748B] pt-1">
                            {brief.validationReport.issues.map((iss, idx) => (
                              <li key={`${iss.itemId ?? 'issue'}-${idx}`}>
                                <strong className="text-[#172554]">{iss.stage}:</strong>{' '}
                                {iss.message}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      {/* Scope Risk Radar */}
                      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-3 shadow-sm">
                        <div className="flex items-center gap-2 text-sm font-semibold text-[#172554]">
                          <Radar className="h-4 w-4 text-[#DC5555]" />
                          Scope Risk Radar
                        </div>
                        <div className="space-y-2.5">
                          {brief.scopeRisks.map((risk) => (
                            <div
                              key={risk.id}
                              className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-1"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm font-semibold text-[#172554]">
                                  {risk.title}
                                </span>
                                <span className="rounded-full bg-[#DC5555]/10 border border-[#DC5555]/25 px-2 py-0.5 text-[11px] font-semibold uppercase text-[#DC5555]">
                                  {risk.riskLevel}
                                </span>
                              </div>
                              <p className="text-xs text-[#64748B]">{risk.whyItMatters}</p>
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
                          className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-2.5 shadow-sm"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-semibold text-[#64748B]">
                                {req.id}
                              </span>
                              <span className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#64748B]">
                                {req.category}
                              </span>
                            </div>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                                req.evidenceStatus === 'confirmed'
                                  ? 'border-[#16A34A]/30 bg-[#16A34A]/10 text-[#16A34A]'
                                  : 'border-[#D99A32]/30 bg-[#D99A32]/10 text-[#D99A32]'
                              }`}
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              {req.evidenceStatus}
                            </span>
                          </div>
                          <p className="text-sm font-medium text-[#172554]">{req.description}</p>
                          <button
                            onClick={() => handleLocateQuote(req.supportingQuote)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs text-[#3978E8] hover:border-[#3978E8]/40 transition-colors text-left"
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
                          className={`rounded-xl border p-4 space-y-2.5 shadow-sm ${
                            amb.resolved
                              ? 'border-[#16A34A]/30 bg-[#16A34A]/5'
                              : 'border-[#E2E8F0] bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-[#D99A32]">
                              &ldquo;{amb.originalPhrase}&rdquo;
                            </span>
                            <button
                              onClick={() => toggleAmbiguityResolved(amb.id)}
                              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-[#172554] hover:bg-white"
                            >
                              {amb.resolved ? 'Resolved ✓' : 'Mark Resolved'}
                            </button>
                          </div>
                          <p className="text-xs text-[#64748B]">{amb.whyAmbiguous}</p>
                          <div>
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                              Possible Interpretations (Not Confirmed)
                            </span>
                            <ul className="mt-1 list-disc list-inside space-y-1 text-xs text-[#64748B]">
                              {amb.possibleInterpretations.map((interp) => (
                                <li key={interp}>{interp}</li>
                              ))}
                            </ul>
                          </div>
                          <p className="text-xs font-medium text-[#3978E8]">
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
                          className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-2 shadow-sm"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <FileSearch className="h-4 w-4 text-[#3978E8]" />
                              <span className="text-sm font-semibold text-[#172554]">
                                {m.missingDecision}
                              </span>
                            </div>
                            <span className="rounded-full bg-[#3978E8]/10 border border-[#3978E8]/20 px-2 py-0.5 text-[11px] font-semibold uppercase text-[#3978E8]">
                              {m.priority}
                            </span>
                          </div>
                          <p className="text-xs text-[#64748B]">{m.whyItMatters}</p>
                          <p className="text-xs text-[#64748B]">
                            <strong className="text-[#172554]">Impact if unresolved:</strong>{' '}
                            {m.impactIfUnresolved}
                          </p>
                          <p className="text-xs text-[#3978E8] font-medium">
                            <strong>Suggested question:</strong> {m.recommendedQuestion}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeTab === 'contradictions' && (
                    <div className="space-y-3">
                      {brief.contradictions.length === 0 ? (
                        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 text-sm text-[#64748B]">
                          No contradictions detected.
                        </div>
                      ) : (
                        brief.contradictions.map((c) => (
                          <div
                            key={c.id}
                            className="rounded-xl border border-[#DC5555]/30 bg-white p-4 space-y-2.5 shadow-sm"
                          >
                            <div className="flex items-center gap-2 text-[#DC5555] font-semibold text-sm">
                              <AlertTriangle className="h-4 w-4" />
                              <span>
                                {c.conflictingStatements[0]} vs. {c.conflictingStatements[1]}
                              </span>
                            </div>
                            <p className="text-xs text-[#64748B]">{c.whyConflict}</p>
                            <div className="flex flex-wrap gap-2">
                              {c.sourceQuotes.map((q) => (
                                <button
                                  key={q}
                                  onClick={() => handleLocateQuote(q)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#DC5555]/25 bg-[#DC5555]/5 px-2.5 py-1 text-xs text-[#DC5555] hover:border-[#DC5555]"
                                >
                                  <Quote className="h-3 w-3" />
                                  &ldquo;{q}&rdquo;
                                </button>
                              ))}
                            </div>
                            <p className="text-xs font-medium text-[#3978E8]">
                              Clarification needed: {c.clarificationNeeded}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {activeTab === 'dependencies' && (
                    <div className="space-y-4">
                      {brief.dependencies.length === 0 ? (
                        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 text-sm text-[#64748B]">
                          No requirement dependencies detected.
                        </div>
                      ) : (
                        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-4 shadow-sm">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 text-sm font-semibold text-[#172554]">
                              <GitBranch className="h-4 w-4 text-[#3978E8]" />
                              Dependency Graph
                            </div>
                            <span className="text-xs text-[#64748B]">
                              {brief.dependencies.length} mapped relationship(s)
                            </span>
                          </div>

                          <div className="space-y-3">
                            {brief.dependencies.map((dep) => {
                              const badgeColor =
                                dep.dependencyType === 'explicit'
                                  ? 'border-[#16A34A]/30 bg-[#16A34A]/10 text-[#16A34A]'
                                  : dep.dependencyType === 'potential'
                                  ? 'border-[#D99A32]/30 bg-[#D99A32]/10 text-[#D99A32]'
                                  : 'border-[#3978E8]/30 bg-[#3978E8]/10 text-[#3978E8]';
                              return (
                                <div
                                  key={dep.id}
                                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-2"
                                >
                                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                                    <span className="inline-flex items-center rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-semibold text-[#172554] shadow-sm">
                                      {dep.sourceRequirement}
                                    </span>
                                    <div className="flex items-center gap-1.5 text-[#3978E8]">
                                      <span className="hidden sm:inline-block h-px w-6 bg-[#3978E8]/50" />
                                      <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${badgeColor}`}>
                                        {dep.dependencyType.replace('_', ' ')}
                                      </span>
                                    </div>
                                    <span className="inline-flex items-center rounded-lg border border-[#69B9AD]/40 bg-white px-2.5 py-1 text-xs font-semibold text-[#172554] shadow-sm">
                                      {dep.dependentComponent}
                                    </span>
                                  </div>
                                  <p className="text-xs text-[#64748B]">{dep.rationale}</p>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {brief.unresolvedScopeDecisions.length > 0 && (
                        <div className="rounded-2xl border border-[#D99A32]/30 bg-white p-4 space-y-2 shadow-sm">
                          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#D99A32]">
                            Unresolved Scope Decisions
                          </h4>
                          <ul className="list-disc list-inside space-y-1 text-xs text-[#64748B]">
                            {brief.unresolvedScopeDecisions.map((item) => (
                              <li key={item}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  {activeTab === 'deliverables' && (
                    <div className="space-y-3">
                      {/* Add Deliverable Form */}
                      <div className="rounded-xl border border-[#E2E8F0] bg-white p-3.5 space-y-2 shadow-sm">
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            value={newDeliverableTitle}
                            onChange={(e) => setNewDeliverableTitle(e.target.value)}
                            placeholder="Add deliverable title..."
                            className="flex-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs text-[#172554] placeholder:text-[#94A3B8] focus:border-[#3978E8] focus:bg-white focus:outline-none"
                          />
                          <input
                            value={newDeliverableDesc}
                            onChange={(e) => setNewDeliverableDesc(e.target.value)}
                            placeholder="Short description (optional)"
                            className="flex-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs text-[#172554] placeholder:text-[#94A3B8] focus:border-[#3978E8] focus:bg-white focus:outline-none"
                          />
                          <button
                            onClick={addDeliverable}
                            className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#3978E8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2d68d4]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Add
                          </button>
                        </div>
                      </div>

                      {brief.deliverables.map((del) => (
                        <div
                          key={del.id}
                          className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-2.5 shadow-sm"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <input
                                type="checkbox"
                                checked={del.completed}
                                onChange={() => toggleDeliverableComplete(del.id)}
                                className="h-4 w-4 rounded border-[#E2E8F0] text-[#3978E8]"
                              />
                              {editingDeliverableId === del.id ? (
                                <input
                                  value={del.title}
                                  onChange={(e) =>
                                    updateDeliverable(del.id, e.target.value, del.description)
                                  }
                                  className="rounded-md border border-[#3978E8] bg-[#F8FAFC] px-2 py-0.5 text-sm font-semibold text-[#172554] focus:outline-none"
                                />
                              ) : (
                                <span
                                  className={`text-sm font-semibold ${
                                    del.completed
                                      ? 'line-through text-[#94A3B8]'
                                      : 'text-[#172554]'
                                  }`}
                                >
                                  {del.title}
                                </span>
                              )}
                              <span className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#64748B]">
                                {del.classification}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => toggleDeliverableApproval(del.id, 'approved')}
                                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium border ${
                                  del.approvalState === 'approved'
                                    ? 'border-[#16A34A] bg-[#16A34A]/10 text-[#16A34A]'
                                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] hover:text-[#172554]'
                                }`}
                              >
                                <CheckCircle2 className="h-3 w-3" />
                                Approve
                              </button>
                              <button
                                onClick={() => toggleDeliverableApproval(del.id, 'rejected')}
                                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium border ${
                                  del.approvalState === 'rejected'
                                    ? 'border-[#DC5555] bg-[#DC5555]/10 text-[#DC5555]'
                                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] hover:text-[#172554]'
                                }`}
                              >
                                <XCircle className="h-3 w-3" />
                                Reject
                              </button>
                              <button
                                onClick={() =>
                                  setEditingDeliverableId(
                                    editingDeliverableId === del.id ? null : del.id
                                  )
                                }
                                className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1.5 text-[#64748B] hover:text-[#172554]"
                                title="Edit deliverable"
                              >
                                {editingDeliverableId === del.id ? (
                                  <Check className="h-3 w-3 text-[#16A34A]" />
                                ) : (
                                  <Pencil className="h-3 w-3" />
                                )}
                              </button>
                              <button
                                onClick={() => removeDeliverable(del.id)}
                                className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1.5 text-[#64748B] hover:text-[#DC5555]"
                                title="Remove deliverable"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>

                          {editingDeliverableId === del.id ? (
                            <textarea
                              value={del.description}
                              onChange={(e) =>
                                updateDeliverable(del.id, del.title, e.target.value)
                              }
                              rows={2}
                              className="w-full rounded-lg border border-[#3978E8] bg-[#F8FAFC] p-2 text-xs text-[#172554] focus:outline-none"
                            />
                          ) : (
                            <p className="text-xs text-[#64748B]">{del.description}</p>
                          )}

                          <div className="pt-1 space-y-1.5">
                            <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                              <ListChecks className="h-3.5 w-3.5" />
                              Acceptance Criteria
                            </div>
                            {del.acceptanceCriteria.map((ac) => (
                              <div
                                key={ac.id}
                                className="flex items-center justify-between gap-2 pl-4 text-xs text-[#172554]"
                              >
                                <span>
                                  • {ac.criterion}{' '}
                                  {ac.isProposed && (
                                    <span className="text-[#D99A32] font-medium">(Proposed)</span>
                                  )}
                                </span>
                                <button
                                  onClick={() => removeAcceptanceCriterion(del.id, ac.id)}
                                  className="text-[#94A3B8] hover:text-[#DC5555] shrink-0"
                                  title="Remove criterion"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            ))}
                            <div className="flex gap-2 pl-4 pt-1">
                              <input
                                value={newCriterionDrafts[del.id] ?? ''}
                                onChange={(e) =>
                                  setNewCriterionDrafts((prev) => ({
                                    ...prev,
                                    [del.id]: e.target.value,
                                  }))
                                }
                                placeholder="Add acceptance criterion..."
                                className="flex-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs text-[#172554] placeholder:text-[#94A3B8] focus:border-[#3978E8] focus:bg-white focus:outline-none"
                              />
                              <button
                                onClick={() => addAcceptanceCriterion(del.id)}
                                className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-semibold text-[#3978E8] hover:bg-white"
                              >
                                + Add
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeTab === 'questions' && (
                    <div className="space-y-3">
                      {/* Add Client Question Form */}
                      <div className="rounded-xl border border-[#E2E8F0] bg-white p-3.5 space-y-2 shadow-sm">
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            value={newQuestionText}
                            onChange={(e) => setNewQuestionText(e.target.value)}
                            placeholder="Add a custom clarification question..."
                            className="flex-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs text-[#172554] placeholder:text-[#94A3B8] focus:border-[#3978E8] focus:bg-white focus:outline-none"
                          />
                          <input
                            value={newQuestionTopic}
                            onChange={(e) => setNewQuestionTopic(e.target.value)}
                            placeholder="Topic (e.g. Budget)"
                            className="sm:w-40 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs text-[#172554] placeholder:text-[#94A3B8] focus:border-[#3978E8] focus:bg-white focus:outline-none"
                          />
                          <button
                            onClick={addQuestion}
                            className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#3978E8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2d68d4]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Add
                          </button>
                        </div>
                      </div>

                      {brief.clientQuestions.map((q) => (
                        <div
                          key={q.id}
                          className={`rounded-xl border p-4 space-y-2 shadow-sm ${
                            q.answered
                              ? 'border-[#16A34A]/30 bg-[#16A34A]/5'
                              : 'border-[#E2E8F0] bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3978E8]">
                              <HelpCircle className="h-3.5 w-3.5" />
                              {q.priority.replace('_', ' ')} · {q.relatedTopic}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => toggleQuestionAnswered(q.id)}
                                className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-[11px] font-medium text-[#64748B] hover:text-[#172554]"
                              >
                                {q.answered ? 'Answered ✓' : 'Mark Answered'}
                              </button>
                              <button
                                onClick={() =>
                                  setEditingQuestionId(editingQuestionId === q.id ? null : q.id)
                                }
                                className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-[11px] font-medium text-[#64748B] hover:text-[#172554]"
                              >
                                {editingQuestionId === q.id ? 'Done' : 'Edit'}
                              </button>
                              <button
                                onClick={() => handleCopy(q.question, q.id)}
                                className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-[11px] font-medium text-[#64748B] hover:text-[#172554]"
                              >
                                {copiedKey === q.id ? 'Copied' : 'Copy'}
                              </button>
                              <button
                                onClick={() => removeQuestion(q.id)}
                                className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-1 text-[#64748B] hover:text-[#DC5555]"
                                title="Remove question"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                          {editingQuestionId === q.id ? (
                            <textarea
                              value={q.question}
                              onChange={(e) => updateQuestionText(q.id, e.target.value)}
                              rows={2}
                              className="w-full rounded-lg border border-[#3978E8] bg-[#F8FAFC] p-2 text-sm text-[#172554] focus:outline-none"
                            />
                          ) : (
                            <p className="text-sm font-medium text-[#172554]">{q.question}</p>
                          )}
                          <p className="text-xs text-[#64748B]">{q.rationale}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeTab === 'ask' && (
                    <div className="space-y-4">
                      <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3 shadow-sm">
                        <div className="flex items-center gap-2 text-sm font-semibold text-[#172554]">
                          <MessageSquare className="h-4 w-4 text-[#3978E8]" />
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
                              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-[#64748B] hover:border-[#3978E8]/40 hover:text-[#172554]"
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
                            className="flex-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#172554] placeholder:text-[#94A3B8] focus:border-[#3978E8] focus:bg-white focus:outline-none"
                          />
                          <button
                            onClick={() => handleAskBriefReady()}
                            disabled={askLoading}
                            className="rounded-lg bg-[#3978E8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2d68d4] disabled:opacity-50"
                          >
                            {askLoading ? 'Asking...' : 'Ask'}
                          </button>
                        </div>
                        {askError && <p className="text-xs text-[#D99A32]">{askError}</p>}
                      </div>

                      {askResponse && (
                        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3 shadow-sm">
                          <p className="text-sm text-[#172554] leading-relaxed">
                            {askResponse.answer}
                          </p>
                          {askResponse.evidenceQuotes.length > 0 && (
                            <div className="space-y-1">
                              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#16A34A]">
                                Direct Evidence Quotes
                              </span>
                              {askResponse.evidenceQuotes.map((eq) => (
                                <p key={eq} className="text-xs text-[#16A34A] font-mono">
                                  • &ldquo;{eq}&rdquo;
                                </p>
                              ))}
                            </div>
                          )}
                          {askResponse.inferences.length > 0 && (
                            <div className="space-y-1">
                              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#D99A32]">
                                Analytical Inferences
                              </span>
                              {askResponse.inferences.map((inf) => (
                                <p key={inf} className="text-xs text-[#D99A32]">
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
                      <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3 shadow-sm">
                        <div className="flex items-center gap-2 text-sm font-semibold text-[#172554]">
                          <Scale className="h-4 w-4 text-[#3978E8]" />
                          Scope Change Comparison
                        </div>
                        <p className="text-xs text-[#64748B]">
                          Paste an updated client request below to compare it against the original
                          request on the left.
                        </p>
                        <textarea
                          value={updatedRequestText}
                          onChange={(e) => setUpdatedRequestText(e.target.value)}
                          rows={5}
                          placeholder="Paste the updated client message here..."
                          className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm text-[#172554] placeholder:text-[#94A3B8] focus:border-[#3978E8] focus:bg-white focus:outline-none font-mono"
                        />
                        <button
                          onClick={handleCompareScopes}
                          disabled={compareLoading}
                          className="rounded-lg bg-[#3978E8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2d68d4] disabled:opacity-50"
                        >
                          {compareLoading ? 'Comparing...' : 'Compare Scope Versions'}
                        </button>
                        {compareError && <p className="text-xs text-[#D99A32]">{compareError}</p>}
                      </div>

                      {compareResult && (
                        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3 shadow-sm">
                          <p className="text-xs text-[#3978E8] font-semibold">
                            Scope Impact: {compareResult.potentialScopeImpact}
                          </p>
                          {compareResult.newRequirements.length > 0 && (
                            <div>
                              <span className="text-xs font-semibold text-[#16A34A]">
                                New Requirements
                              </span>
                              <ul className="mt-1 list-disc list-inside text-xs text-[#64748B] space-y-0.5">
                                {compareResult.newRequirements.map((r) => (
                                  <li key={r}>{r}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {compareResult.removedRequirements.length > 0 && (
                            <div>
                              <span className="text-xs font-semibold text-[#DC5555]">
                                Removed Requirements
                              </span>
                              <ul className="mt-1 list-disc list-inside text-xs text-[#64748B] space-y-0.5">
                                {compareResult.removedRequirements.map((r) => (
                                  <li key={r}>{r}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {compareResult.modifiedRequirements.length > 0 && (
                            <div>
                              <span className="text-xs font-semibold text-[#D99A32]">
                                Modified Requirements
                              </span>
                              <ul className="mt-1 space-y-1 text-xs text-[#64748B]">
                                {compareResult.modifiedRequirements.map((m, idx) => (
                                  <li key={idx}>
                                    <strong className="text-[#172554]">{m.before}</strong> &rarr;{' '}
                                    <strong className="text-[#172554]">{m.after}</strong> (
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
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-3 shadow-sm">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
        {label}
      </div>
      <div className={`mt-1 text-xl font-bold ${accent}`}>{value}</div>
    </div>
  );
}
