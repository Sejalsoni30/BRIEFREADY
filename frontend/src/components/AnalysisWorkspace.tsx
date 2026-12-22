import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Cloud,
  CloudOff,
  Copy,
  Download,
  History,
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
  Lock,
  Unlock,
  XCircle,
  Info,
} from 'lucide-react';
import BriefReadyLogo from './BriefReadyLogo.js';
import {
  EditedBadge,
  ItemEditActions,
  ToastNotification,
} from './BriefItemControls.js';
import type {
  AmbiguityItem,
  AskBriefReadyResponse,
  ClientQuestion,
  ContradictionItem,
  DeliverableClassification,
  DeliverableItem,
  DependencyItem,
  DependencyType,
  EvidenceStatus,
  ExtractedRequirement,
  MissingDecision,
  PipelineStageStatus,
  PriorityLevel,
  ProjectBrief,
  QuestionPriority,
  RequirementCategory,
  ScopeComparisonResult,
} from '@briefready/shared';
import { EXAMPLE_PRESETS, DEMO_EXAMPLE_BRIEF } from '../data/examplePresets.js';
import { apiUrl } from '../lib/api.js';
import {
  deleteBriefFromCloud,
  isCloudDbEnabled,
  loadBriefFromCloud,
  loadLocalBriefIndex,
  makeCloudSafeBriefId,
  saveBriefToCloud,
  type CloudSyncStatus,
  type SavedBriefIndexEntry,
} from '../lib/briefStore.js';

interface AnalysisWorkspaceProps {
  initialBrief: ProjectBrief | null;
  backendHealthy: boolean | null;
  backendWaking?: boolean;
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
  backendWaking = false,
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
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [unlockNewRequest, setUnlockNewRequest] = useState(false);
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>(() =>
    isCloudDbEnabled() ? 'idle' : 'disabled'
  );
  const [savedBriefs, setSavedBriefs] = useState<SavedBriefIndexEntry[]>(() =>
    loadLocalBriefIndex()
  );
  const [historyOpen, setHistoryOpen] = useState(false);
  const cloudSyncReadyRef = useRef(false);
  const cloudSaveTimerRef = useRef<number | null>(null);

  const [baselineBrief, setBaselineBrief] = useState<ProjectBrief | null>(() => {
    const active =
      initialBrief ??
      (() => {
        try {
          const saved = localStorage.getItem('briefready_saved_brief');
          return saved ? (JSON.parse(saved) as ProjectBrief) : null;
        } catch {
          return null;
        }
      })();
    if (!active) return null;
    try {
      const savedBase = localStorage.getItem(`briefready_baseline_${active.id}`);
      return savedBase
        ? (JSON.parse(savedBase) as ProjectBrief)
        : structuredClone(active);
    } catch {
      return structuredClone(active);
    }
  });

  const [editedMap, setEditedMap] = useState<Record<string, boolean>>(() => {
    const active =
      initialBrief ??
      (() => {
        try {
          const saved = localStorage.getItem('briefready_saved_brief');
          return saved ? (JSON.parse(saved) as ProjectBrief) : null;
        } catch {
          return null;
        }
      })();
    if (!active) return {};
    try {
      const savedEdits = localStorage.getItem(`briefready_edits_${active.id}`);
      return savedEdits ? (JSON.parse(savedEdits) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  const [activeEditKey, setActiveEditKey] = useState<string | null>(null);
  const [summaryDraft, setSummaryDraft] = useState('');
  const [reqDraft, setReqDraft] = useState<ExtractedRequirement | null>(null);
  const [ambDraft, setAmbDraft] = useState<
    (AmbiguityItem & { interpretationsText: string }) | null
  >(null);
  const [missingDraft, setMissingDraft] = useState<MissingDecision | null>(null);
  const [contraDraft, setContraDraft] = useState<ContradictionItem | null>(null);
  const [depDraft, setDepDraft] = useState<DependencyItem | null>(null);
  const [delDraft, setDelDraft] = useState<DeliverableItem | null>(null);
  const [questionDraft, setQuestionDraft] = useState<ClientQuestion | null>(null);

  const [newDeliverableTitle, setNewDeliverableTitle] = useState('');
  const [newDeliverableDesc, setNewDeliverableDesc] = useState('');
  const [newQuestionText, setNewQuestionText] = useState('');
  const [newQuestionTopic, setNewQuestionTopic] = useState('');
  const [newCriterionDrafts, setNewCriterionDrafts] = useState<Record<string, string>>({});
  const [editingCriterion, setEditingCriterion] = useState<{
    delId: string;
    acId: string;
    text: string;
  } | null>(null);
  const [askInput, setAskInput] = useState('');
  const [askLoading, setAskLoading] = useState(false);
  const [askResponse, setAskResponse] = useState<AskBriefReadyResponse | null>(null);
  const [askError, setAskError] = useState<string | null>(null);
  const [updatedRequestText, setUpdatedRequestText] = useState('');
  const [compareLoading, setCompareLoading] = useState(false);
  const [compareResult, setCompareResult] = useState<ScopeComparisonResult | null>(null);
  const [compareError, setCompareError] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2200);
  };

  useEffect(() => {
    try {
      if (brief) {
        localStorage.setItem('briefready_saved_brief', JSON.stringify(brief));
        localStorage.setItem(`briefready_edits_${brief.id}`, JSON.stringify(editedMap));
        if (baselineBrief && baselineBrief.id === brief.id) {
          localStorage.setItem(
            `briefready_baseline_${brief.id}`,
            JSON.stringify(baselineBrief)
          );
        }
      } else {
        localStorage.removeItem('briefready_saved_brief');
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [brief, editedMap, baselineBrief]);

  // Debounced auto-sync edits of saved/analyzed briefs to Cloud Firestore
  useEffect(() => {
    if (!isCloudDbEnabled() || !brief || !baselineBrief || baselineBrief.id !== brief.id) {
      return;
    }
    if (!cloudSyncReadyRef.current) {
      cloudSyncReadyRef.current = true;
      return;
    }
    // Skip auto-uploading unedited demo examples
    if (
      brief.id.startsWith('example-brief') &&
      Object.keys(editedMap).length === 0
    ) {
      return;
    }

    if (cloudSaveTimerRef.current) window.clearTimeout(cloudSaveTimerRef.current);
    cloudSaveTimerRef.current = window.setTimeout(async () => {
      setCloudStatus('saving');
      const res = await saveBriefToCloud({ brief, baseline: baselineBrief, editedMap });
      if (res.ok) {
        setCloudStatus('synced');
        setSavedBriefs(loadLocalBriefIndex());
      } else {
        setCloudStatus('error');
      }
    }, 900);

    return () => {
      if (cloudSaveTimerRef.current) window.clearTimeout(cloudSaveTimerRef.current);
    };
  }, [brief, baselineBrief, editedMap]);

  const triggerCloudSave = async (
    targetBrief: ProjectBrief,
    targetBaseline: ProjectBrief,
    targetEdited: Record<string, boolean>,
    toastOnSuccess = false
  ) => {
    if (!isCloudDbEnabled()) return;
    setCloudStatus('saving');
    const res = await saveBriefToCloud({
      brief: targetBrief,
      baseline: targetBaseline,
      editedMap: targetEdited,
    });
    if (res.ok) {
      setCloudStatus('synced');
      setSavedBriefs(loadLocalBriefIndex());
      if (toastOnSuccess) showToast('Saved brief to Cloud Firestore');
    } else {
      setCloudStatus('error');
      if (toastOnSuccess) {
        showToast('Cloud save unavailable — kept safely in browser storage');
      }
    }
  };

  const handleOpenSavedBrief = async (entry: SavedBriefIndexEntry) => {
    setHistoryOpen(false);
    const loaded = await loadBriefFromCloud(entry.id);
    if (!loaded) {
      showToast('Could not load brief from Cloud Firestore');
      return;
    }
    cloudSyncReadyRef.current = false;
    setBrief(loaded.brief);
    setBaselineBrief(loaded.baseline);
    setEditedMap(loaded.editedMap ?? {});
    setRequestText(loaded.originalRequest);
    setUnlockNewRequest(false);
    cancelActiveEdit();
    setHasPipelineRun(false);
    setActiveTab('overview');
    setCloudStatus('synced');
    showToast(`Loaded "${entry.title}"`);
  };

  const handleDeleteSavedBrief = async (id: string) => {
    await deleteBriefFromCloud(id);
    setSavedBriefs(loadLocalBriefIndex());
    showToast('Removed brief from saved history');
  };

  const cancelActiveEdit = () => {
    setActiveEditKey(null);
    setReqDraft(null);
    setAmbDraft(null);
    setMissingDraft(null);
    setContraDraft(null);
    setDepDraft(null);
    setDelDraft(null);
    setQuestionDraft(null);
    setEditingCriterion(null);
  };

  const applyNewBriefSession = (data: ProjectBrief, persistToCloud = false) => {
    const safeId = persistToCloud ? makeCloudSafeBriefId(data.id) : data.id;
    const normalized: ProjectBrief = { ...structuredClone(data), id: safeId };
    const baseClone = structuredClone(normalized);
    cloudSyncReadyRef.current = false;
    setBrief(normalized);
    setBaselineBrief(baseClone);
    setEditedMap({});
    setRequestText(normalized.originalRequest);
    setUnlockNewRequest(false);
    cancelActiveEdit();
    try {
      localStorage.setItem(`briefready_baseline_${normalized.id}`, JSON.stringify(baseClone));
      localStorage.setItem(`briefready_edits_${normalized.id}`, JSON.stringify({}));
    } catch {
      // Ignore storage quota errors
    }
    if (persistToCloud && isCloudDbEnabled()) {
      void triggerCloudSave(normalized, baseClone, {});
    }
  };

  const isItemEdited = (section: string, id: string) =>
    Boolean(editedMap[`${section}:${id}`]);

  const markItemEdited = (section: string, id: string) => {
    setEditedMap((prev) => ({ ...prev, [`${section}:${id}`]: true }));
  };

  const clearItemEdited = (section: string, id: string) => {
    setEditedMap((prev) => {
      const next = { ...prev };
      delete next[`${section}:${id}`];
      return next;
    });
  };

  const canRevertItem = (section: string, id: string): boolean => {
    if (!baselineBrief) return false;
    switch (section) {
      case 'overview':
        return true;
      case 'requirement':
        return baselineBrief.requirements.some((r) => r.id === id);
      case 'ambiguity':
        return baselineBrief.ambiguities.some((a) => a.id === id);
      case 'missing':
        return baselineBrief.missingDecisions.some((m) => m.id === id);
      case 'contradiction':
        return baselineBrief.contradictions.some((c) => c.id === id);
      case 'dependency':
        return baselineBrief.dependencies.some((d) => d.id === id);
      case 'deliverable':
        return baselineBrief.deliverables.some((d) => d.id === id);
      case 'question':
        return baselineBrief.clientQuestions.some((q) => q.id === id);
      default:
        return false;
    }
  };

  const revertItem = (section: string, id: string) => {
    if (!brief || !baselineBrief) return;
    if (section === 'overview' && id === 'summary') {
      setBrief({
        ...brief,
        overview: { ...brief.overview, summary: baselineBrief.overview.summary },
      });
    } else if (section === 'requirement') {
      const orig = baselineBrief.requirements.find((r) => r.id === id);
      if (!orig) return;
      setBrief({
        ...brief,
        requirements: brief.requirements.map((r) => (r.id === id ? structuredClone(orig) : r)),
      });
    } else if (section === 'ambiguity') {
      const orig = baselineBrief.ambiguities.find((a) => a.id === id);
      if (!orig) return;
      setBrief({
        ...brief,
        ambiguities: brief.ambiguities.map((a) => (a.id === id ? structuredClone(orig) : a)),
      });
    } else if (section === 'missing') {
      const orig = baselineBrief.missingDecisions.find((m) => m.id === id);
      if (!orig) return;
      setBrief({
        ...brief,
        missingDecisions: brief.missingDecisions.map((m) =>
          m.id === id ? structuredClone(orig) : m
        ),
      });
    } else if (section === 'contradiction') {
      const orig = baselineBrief.contradictions.find((c) => c.id === id);
      if (!orig) return;
      setBrief({
        ...brief,
        contradictions: brief.contradictions.map((c) =>
          c.id === id ? structuredClone(orig) : c
        ),
      });
    } else if (section === 'dependency') {
      const orig = baselineBrief.dependencies.find((d) => d.id === id);
      if (!orig) return;
      setBrief({
        ...brief,
        dependencies: brief.dependencies.map((d) => (d.id === id ? structuredClone(orig) : d)),
      });
    } else if (section === 'deliverable') {
      const orig = baselineBrief.deliverables.find((d) => d.id === id);
      if (!orig) return;
      setBrief({
        ...brief,
        deliverables: brief.deliverables.map((d) => (d.id === id ? structuredClone(orig) : d)),
      });
    } else if (section === 'question') {
      const orig = baselineBrief.clientQuestions.find((q) => q.id === id);
      if (!orig) return;
      setBrief({
        ...brief,
        clientQuestions: brief.clientQuestions.map((q) =>
          q.id === id ? structuredClone(orig) : q
        ),
      });
    }
    clearItemEdited(section, id);
    cancelActiveEdit();
    showToast(`Reverted ${id} to AI-generated value`);
  };

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const sourceLocked = Boolean(brief) && !unlockNewRequest;

  const handleCopy = async (text: string, key: string, toastLabel = 'Copied to clipboard') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      showToast(toastLabel);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      showToast('Clipboard permission blocked in this browser');
    }
  };

  const handleLocateQuote = (quote: string) => {
    setHighlightedQuote(quote);
    setUnlockNewRequest(false);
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

      if (response.status === 429) {
        throw new Error(
          'Rate limit reached. Please wait about a minute before submitting another analysis.'
        );
      }

      if (response.status === 503) {
        throw new Error(
          'The analysis server is temporarily unavailable or still waking up. Please retry in a few seconds.'
        );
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
              applyNewBriefSession(data, true);
              setActiveTab('overview');
              showToast('Analysis complete — ready to edit and export');
            }
          }
        }
      } else {
        const data = (await response.json()) as ProjectBrief;
        applyNewBriefSession(data, true);
        setActiveTab('overview');
        showToast('Analysis complete — ready to edit and export');
      }
    } catch (err: unknown) {
      const raw = err instanceof Error ? err.message : 'Unable to reach analysis service.';
      const friendly =
        raw.toLowerCase().includes('failed to fetch') || raw.toLowerCase().includes('networkerror')
          ? 'Could not reach the analysis server. On free hosting (Render), the server can take up to 50 seconds to wake up—please wait a moment and click Retry.'
          : raw;
      setErrorMessage(friendly);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleLoadExample = () => {
    applyNewBriefSession(DEMO_EXAMPLE_BRIEF);
    setErrorMessage(null);
    setHighlightedQuote(null);
    setAskResponse(null);
    setAskError(null);
    setCompareResult(null);
    setCompareError(null);
    setUpdatedRequestText('');
    setHasPipelineRun(false);
    setActiveTab('overview');
    showToast('Loaded interactive example brief');
  };

  const handleReset = () => {
    if (brief) {
      try {
        localStorage.removeItem(`briefready_baseline_${brief.id}`);
        localStorage.removeItem(`briefready_edits_${brief.id}`);
      } catch {
        // Ignore storage errors
      }
    }
    setRequestText('');
    setBrief(null);
    setBaselineBrief(null);
    setEditedMap({});
    setUnlockNewRequest(false);
    cancelActiveEdit();
    setErrorMessage(null);
    setHighlightedQuote(null);
    setAskResponse(null);
    setAskError(null);
    setCompareResult(null);
    setCompareError(null);
    setUpdatedRequestText('');
    setHasPipelineRun(false);
    setStageStatuses(createInitialStageStatuses());
    showToast('Workspace reset');
  };

  const toggleDeliverableApproval = (id: string, state: 'approved' | 'rejected') => {
    if (!brief) return;
    setBrief({
      ...brief,
      deliverables: brief.deliverables.map((d) =>
        d.id === id ? { ...d, approvalState: d.approvalState === state ? 'pending' : state } : d
      ),
    });
    markItemEdited('deliverable', id);
  };

  const toggleDeliverableComplete = (id: string) => {
    if (!brief) return;
    setBrief({
      ...brief,
      deliverables: brief.deliverables.map((d) =>
        d.id === id ? { ...d, completed: !d.completed } : d
      ),
    });
    markItemEdited('deliverable', id);
  };

  const toggleAmbiguityResolved = (id: string) => {
    if (!brief) return;
    setBrief({
      ...brief,
      ambiguities: brief.ambiguities.map((a) =>
        a.id === id ? { ...a, resolved: !a.resolved } : a
      ),
    });
    markItemEdited('ambiguity', id);
  };

  const handleExportJson = () => {
    if (!brief) return;
    const editedKeys = Object.keys(editedMap).filter((k) => editedMap[k]);
    const exportPayload = {
      ...brief,
      // Guarantee verbatim original request in export
      originalRequest: baselineBrief?.originalRequest ?? brief.originalRequest,
      overview: {
        ...brief.overview,
        ...(isItemEdited('overview', 'summary') ? { edited: true } : {}),
      },
      requirements: brief.requirements.map((r) => ({
        ...r,
        ...(isItemEdited('requirement', r.id) ? { edited: true } : {}),
      })),
      ambiguities: brief.ambiguities.map((a) => ({
        ...a,
        ...(isItemEdited('ambiguity', a.id) ? { edited: true } : {}),
      })),
      missingDecisions: brief.missingDecisions.map((m) => ({
        ...m,
        ...(isItemEdited('missing', m.id) ? { edited: true } : {}),
      })),
      contradictions: brief.contradictions.map((c) => ({
        ...c,
        ...(isItemEdited('contradiction', c.id) ? { edited: true } : {}),
      })),
      dependencies: brief.dependencies.map((d) => ({
        ...d,
        ...(isItemEdited('dependency', d.id) ? { edited: true } : {}),
      })),
      deliverables: brief.deliverables.map((d) => ({
        ...d,
        ...(isItemEdited('deliverable', d.id) ? { edited: true } : {}),
      })),
      clientQuestions: brief.clientQuestions.map((q) => ({
        ...q,
        ...(isItemEdited('question', q.id) ? { edited: true } : {}),
      })),
      exportMeta: {
        exportedAt: new Date().toISOString(),
        originalRequestPreserved: true,
        editedItemCount: editedKeys.length,
        editedKeys,
      },
    };
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `briefready-${brief.id.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(
      editedKeys.length > 0
        ? `Exported JSON with ${editedKeys.length} edited item(s)`
        : 'Exported project brief JSON'
    );
  };

  const saveSummary = () => {
    if (!brief || !summaryDraft.trim()) return;
    setBrief({
      ...brief,
      overview: { ...brief.overview, summary: summaryDraft.trim() },
    });
    markItemEdited('overview', 'summary');
    cancelActiveEdit();
    showToast('Saved overview summary');
  };

  const saveRequirement = () => {
    if (!brief || !reqDraft || !reqDraft.description.trim()) return;
    setBrief({
      ...brief,
      requirements: brief.requirements.map((r) =>
        r.id === reqDraft.id
          ? {
              ...r,
              description: reqDraft.description.trim(),
              category: reqDraft.category,
              evidenceStatus: reqDraft.evidenceStatus,
            }
          : r
      ),
    });
    markItemEdited('requirement', reqDraft.id);
    cancelActiveEdit();
    showToast(`Saved ${reqDraft.id}`);
  };

  const saveAmbiguity = () => {
    if (!brief || !ambDraft || !ambDraft.whyAmbiguous.trim()) return;
    const interpretations = ambDraft.interpretationsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    setBrief({
      ...brief,
      ambiguities: brief.ambiguities.map((a) =>
        a.id === ambDraft.id
          ? {
              ...a,
              whyAmbiguous: ambDraft.whyAmbiguous.trim(),
              possibleInterpretations:
                interpretations.length > 0 ? interpretations : a.possibleInterpretations,
              informationNeeded: ambDraft.informationNeeded.trim(),
              priority: ambDraft.priority,
              resolutionNote: ambDraft.resolutionNote?.trim() || undefined,
            }
          : a
      ),
    });
    markItemEdited('ambiguity', ambDraft.id);
    cancelActiveEdit();
    showToast(`Saved ${ambDraft.id}`);
  };

  const saveMissingDecision = () => {
    if (!brief || !missingDraft || !missingDraft.missingDecision.trim()) return;
    setBrief({
      ...brief,
      missingDecisions: brief.missingDecisions.map((m) =>
        m.id === missingDraft.id
          ? {
              ...m,
              missingDecision: missingDraft.missingDecision.trim(),
              whyItMatters: missingDraft.whyItMatters.trim(),
              impactIfUnresolved: missingDraft.impactIfUnresolved.trim(),
              recommendedQuestion: missingDraft.recommendedQuestion.trim(),
              priority: missingDraft.priority,
            }
          : m
      ),
    });
    markItemEdited('missing', missingDraft.id);
    cancelActiveEdit();
    showToast(`Saved ${missingDraft.id}`);
  };

  const saveContradiction = () => {
    if (!brief || !contraDraft) return;
    setBrief({
      ...brief,
      contradictions: brief.contradictions.map((c) =>
        c.id === contraDraft.id
          ? {
              ...c,
              conflictingStatements: [
                contraDraft.conflictingStatements[0].trim() || c.conflictingStatements[0],
                contraDraft.conflictingStatements[1].trim() || c.conflictingStatements[1],
              ],
              whyConflict: contraDraft.whyConflict.trim(),
              clarificationNeeded: contraDraft.clarificationNeeded.trim(),
              severity: contraDraft.severity,
            }
          : c
      ),
    });
    markItemEdited('contradiction', contraDraft.id);
    cancelActiveEdit();
    showToast(`Saved ${contraDraft.id}`);
  };

  const saveDependency = () => {
    if (!brief || !depDraft || !depDraft.sourceRequirement.trim()) return;
    setBrief({
      ...brief,
      dependencies: brief.dependencies.map((d) =>
        d.id === depDraft.id
          ? {
              ...d,
              sourceRequirement: depDraft.sourceRequirement.trim(),
              dependentComponent: depDraft.dependentComponent.trim(),
              dependencyType: depDraft.dependencyType,
              rationale: depDraft.rationale.trim(),
              unresolvedScopeDecision: depDraft.unresolvedScopeDecision?.trim() || undefined,
            }
          : d
      ),
    });
    markItemEdited('dependency', depDraft.id);
    cancelActiveEdit();
    showToast(`Saved ${depDraft.id}`);
  };

  const saveDeliverable = () => {
    if (!brief || !delDraft || !delDraft.title.trim()) return;
    setBrief({
      ...brief,
      deliverables: brief.deliverables.map((d) =>
        d.id === delDraft.id
          ? {
              ...d,
              title: delDraft.title.trim(),
              description: delDraft.description.trim(),
              classification: delDraft.classification,
            }
          : d
      ),
    });
    markItemEdited('deliverable', delDraft.id);
    cancelActiveEdit();
    showToast(`Saved ${delDraft.id}`);
  };

  const saveCriterion = () => {
    if (!brief || !editingCriterion || !editingCriterion.text.trim()) return;
    setBrief({
      ...brief,
      deliverables: brief.deliverables.map((d) =>
        d.id === editingCriterion.delId
          ? {
              ...d,
              acceptanceCriteria: d.acceptanceCriteria.map((ac) =>
                ac.id === editingCriterion.acId
                  ? { ...ac, criterion: editingCriterion.text.trim() }
                  : ac
              ),
            }
          : d
      ),
    });
    markItemEdited('deliverable', editingCriterion.delId);
    setEditingCriterion(null);
    showToast('Saved acceptance criterion');
  };

  const saveQuestion = () => {
    if (!brief || !questionDraft || !questionDraft.question.trim()) return;
    setBrief({
      ...brief,
      clientQuestions: brief.clientQuestions.map((q) =>
        q.id === questionDraft.id
          ? {
              ...q,
              question: questionDraft.question.trim(),
              priority: questionDraft.priority,
              relatedTopic: questionDraft.relatedTopic.trim(),
              rationale: questionDraft.rationale.trim(),
              clientAnswer: questionDraft.clientAnswer?.trim() || undefined,
            }
          : q
      ),
    });
    markItemEdited('question', questionDraft.id);
    cancelActiveEdit();
    showToast(`Saved ${questionDraft.id}`);
  };

  const addDeliverable = () => {
    if (!brief || !newDeliverableTitle.trim()) return;
    const nextId = `DEL-${Date.now().toString(36).slice(-4).toUpperCase()}`;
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
    markItemEdited('deliverable', nextId);
    setNewDeliverableTitle('');
    setNewDeliverableDesc('');
    showToast(`Added deliverable ${nextId}`);
  };

  const removeDeliverable = (id: string) => {
    if (!brief) return;
    setBrief({
      ...brief,
      deliverables: brief.deliverables.filter((d) => d.id !== id),
    });
    clearItemEdited('deliverable', id);
    if (activeEditKey === `deliverable:${id}`) cancelActiveEdit();
    showToast(`Removed deliverable ${id}`);
  };

  const addQuestion = () => {
    if (!brief || !newQuestionText.trim()) return;
    const nextId = `Q-${Date.now().toString(36).slice(-4).toUpperCase()}`;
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
    markItemEdited('question', nextId);
    setNewQuestionText('');
    setNewQuestionTopic('');
    showToast(`Added question ${nextId}`);
  };

  const removeQuestion = (id: string) => {
    if (!brief) return;
    setBrief({
      ...brief,
      clientQuestions: brief.clientQuestions.filter((q) => q.id !== id),
    });
    clearItemEdited('question', id);
    if (activeEditKey === `question:${id}`) cancelActiveEdit();
    showToast(`Removed question ${id}`);
  };

  const toggleQuestionAnswered = (id: string) => {
    if (!brief) return;
    setBrief({
      ...brief,
      clientQuestions: brief.clientQuestions.map((q) =>
        q.id === id ? { ...q, answered: !q.answered } : q
      ),
    });
    markItemEdited('question', id);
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
                  id: `AC-${Date.now().toString(36).slice(-4).toUpperCase()}`,
                  criterion: text,
                  isProposed: true,
                  approved: false,
                },
              ],
            }
          : d
      ),
    });
    markItemEdited('deliverable', deliverableId);
    setNewCriterionDrafts((prev) => ({ ...prev, [deliverableId]: '' }));
    showToast('Added acceptance criterion');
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
    markItemEdited('deliverable', deliverableId);
    showToast('Removed acceptance criterion');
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
        if (res.status === 429) {
          throw new Error('Rate limit reached. Please wait a minute and try again.');
        }
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || `Request failed (HTTP ${res.status})`);
      }
      setAskResponse((await res.json()) as AskBriefReadyResponse);
    } catch (err: unknown) {
      const raw = err instanceof Error ? err.message : 'Unable to query Ask BriefReady';
      setAskError(
        raw.toLowerCase().includes('failed to fetch')
          ? 'Could not reach the server. It may be waking up—please retry in a moment.'
          : raw
      );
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
        if (res.status === 429) {
          throw new Error('Rate limit reached. Please wait a minute and try again.');
        }
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || `Comparison failed (HTTP ${res.status})`);
      }
      setCompareResult((await res.json()) as ScopeComparisonResult);
    } catch (err: unknown) {
      const raw = err instanceof Error ? err.message : 'Scope comparison failed';
      setCompareError(
        raw.toLowerCase().includes('failed to fetch')
          ? 'Could not reach the server. It may be waking up—please retry in a moment.'
          : raw
      );
    } finally {
      setCompareLoading(false);
    }
  };

  const formatBriefMarkdown = (b: ProjectBrief) => {
    const editedTag = (section: string, id: string) =>
      isItemEdited(section, id) ? ' [Edited]' : '';
    const verbatimOriginal = baselineBrief?.originalRequest ?? b.originalRequest;
    const lines = [
      `# ${b.overview.title}`,
      '',
      `## 1. Overview${editedTag('overview', 'summary')}`,
      b.overview.summary,
      '',
      `## 2. Requirements (Quote-Backed)`,
      ...b.requirements.map(
        (r) =>
          `- **${r.id}** [${r.category} · ${r.evidenceStatus}]${editedTag('requirement', r.id)}: ${r.description} (Quote: "${r.supportingQuote}")`
      ),
      '',
      `## 3. Ambiguities`,
      ...b.ambiguities.map(
        (a) =>
          `- **${a.id}**${editedTag('ambiguity', a.id)} ("${a.originalPhrase}") [${a.priority}${a.resolved ? ', Resolved' : ''}]: ${a.whyAmbiguous} — Needed: ${a.informationNeeded}`
      ),
      '',
      `## 4. Missing Decisions`,
      ...b.missingDecisions.map(
        (m) =>
          `- **${m.id} ${m.missingDecision}** [${m.priority}]${editedTag('missing', m.id)}: ${m.whyItMatters} (Impact: ${m.impactIfUnresolved})`
      ),
      '',
      `## 5. Contradictions`,
      ...b.contradictions.map(
        (c) =>
          `- **${c.id}** [${c.severity}]${editedTag('contradiction', c.id)}: ${c.conflictingStatements.join(' vs. ')} — ${c.whyConflict} (Clarification: ${c.clarificationNeeded})`
      ),
      '',
      `## 6. Dependencies`,
      ...b.dependencies.map(
        (dep) =>
          `- [${dep.dependencyType}]${editedTag('dependency', dep.id)} **${dep.sourceRequirement}** -> ${dep.dependentComponent} (${dep.rationale})`
      ),
      '',
      `## 7. Scope Risk Radar`,
      ...b.scopeRisks.map(
        (risk) =>
          `- [${risk.riskLevel.toUpperCase()}] **${risk.title}**: ${risk.whyItMatters}`
      ),
      '',
      `## 8. Deliverables`,
      ...b.deliverables.map((d) => {
        const criteria = d.acceptanceCriteria
          .map((ac) => `  - ${ac.criterion}${ac.isProposed ? ' (Proposed)' : ''}`)
          .join('\n');
        return `- [${d.completed ? 'x' : ' '}] **${d.title}** (${d.classification}, ${d.approvalState})${editedTag('deliverable', d.id)}${d.description ? ` — ${d.description}` : ''}${criteria ? `\n${criteria}` : ''}`;
      }),
      '',
      `## 9. Client Questions`,
      ...b.clientQuestions.map(
        (q, i) =>
          `${i + 1}. [${q.priority} · ${q.relatedTopic}]${editedTag('question', q.id)} ${q.question}${q.answered ? ' (Answered)' : ''}${q.clientAnswer ? `\n   - Client answer: ${q.clientAnswer}` : ''}`
      ),
      '',
      `## 10. Original Client Request (Preserved Verbatim)`,
      `> ${verbatimOriginal}`,
    ];
    return lines.join('\n');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#172554] flex flex-col selection:bg-[#3978E8]/15">
      {/* Top Workspace Header */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/90 backdrop-blur-xl px-4 sm:px-6 py-3">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2 sm:gap-4">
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
            {isCloudDbEnabled() && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setHistoryOpen((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                    cloudStatus === 'synced'
                      ? 'border-[#69B9AD]/45 bg-[#69B9AD]/10 text-[#172554]'
                      : cloudStatus === 'saving'
                      ? 'border-[#3978E8]/35 bg-[#3978E8]/10 text-[#3978E8]'
                      : cloudStatus === 'error'
                      ? 'border-[#D99A32]/40 bg-[#D99A32]/10 text-[#D99A32]'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] hover:text-[#172554]'
                  }`}
                  title="Cloud Firestore sync & saved briefs"
                >
                  {cloudStatus === 'error' ? (
                    <CloudOff className="h-3.5 w-3.5" />
                  ) : (
                    <Cloud className="h-3.5 w-3.5 text-[#3978E8]" />
                  )}
                  <span className="hidden md:inline">
                    {cloudStatus === 'saving'
                      ? 'Syncing...'
                      : cloudStatus === 'synced'
                      ? 'Cloud Saved'
                      : cloudStatus === 'error'
                      ? 'Local Only'
                      : 'Saved Briefs'}
                  </span>
                  {savedBriefs.length > 0 && (
                    <span className="rounded-full bg-[#3978E8]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#3978E8]">
                      {savedBriefs.length}
                    </span>
                  )}
                </button>

                {historyOpen && (
                  <div className="absolute right-0 mt-2 w-72 sm:w-80 rounded-2xl border border-[#E2E8F0] bg-white p-3 shadow-2xl z-40 space-y-2.5">
                    <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#172554]">
                        <History className="h-3.5 w-3.5 text-[#3978E8]" />
                        Saved in Firestore
                      </span>
                      {brief && baselineBrief && (
                        <button
                          type="button"
                          onClick={() => {
                            const safeId = makeCloudSafeBriefId(brief.id);
                            const nextBrief = { ...brief, id: safeId };
                            const nextBase = { ...baselineBrief, id: safeId };
                            setBrief(nextBrief);
                            setBaselineBrief(nextBase);
                            void triggerCloudSave(nextBrief, nextBase, editedMap, true);
                          }}
                          className="rounded-md bg-[#3978E8]/10 px-2 py-1 text-[10px] font-semibold text-[#3978E8] hover:bg-[#3978E8]/20"
                        >
                          Save Current
                        </button>
                      )}
                    </div>
                    {savedBriefs.length === 0 ? (
                      <p className="text-xs text-[#64748B] py-2">
                        No saved briefs yet. Run an analysis or click &ldquo;Save Current&rdquo;
                        to persist to Cloud Firestore.
                      </p>
                    ) : (
                      <ul className="max-h-56 overflow-y-auto space-y-1.5">
                        {savedBriefs.map((entry) => (
                          <li
                            key={entry.id}
                            className="flex items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2"
                          >
                            <button
                              type="button"
                              onClick={() => void handleOpenSavedBrief(entry)}
                              className="text-left min-w-0 flex-1"
                            >
                              <div className="text-xs font-semibold text-[#172554] truncate hover:text-[#3978E8]">
                                {entry.title}
                              </div>
                              <div className="text-[10px] text-[#64748B]">
                                {new Date(entry.updatedAt).toLocaleString()}
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteSavedBrief(entry.id)}
                              className="text-[#94A3B8] hover:text-[#DC5555] shrink-0 p-1"
                              title="Remove saved brief"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            )}

            <span
              className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                backendHealthy
                  ? 'border-[#16A34A]/30 bg-[#16A34A]/10 text-[#16A34A]'
                  : backendWaking
                  ? 'border-[#D99A32]/30 bg-[#D99A32]/10 text-[#D99A32]'
                  : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  backendHealthy
                    ? 'bg-[#16A34A]'
                    : backendWaking
                    ? 'bg-[#D99A32] animate-pulse'
                    : 'bg-[#64748B]'
                }`}
              />
              {backendHealthy
                ? 'API Connected'
                : backendWaking
                ? 'Waking Server...'
                : 'API Offline / Preview'}
            </span>

            {brief && (
              <>
                <button
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-2.5 sm:px-3 py-1.5 text-xs font-medium text-[#172554] hover:bg-[#F8FAFC] transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Export JSON</span>
                  <span className="sm:hidden">JSON</span>
                </button>
                <button
                  onClick={() =>
                    handleCopy(
                      formatBriefMarkdown(brief),
                      'full-brief',
                      'Copied full brief to clipboard'
                    )
                  }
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

      {/* Friendly Wake-Up / Cold-Start Banner */}
      {backendWaking && !backendHealthy && (
        <div className="border-b border-[#D99A32]/30 bg-[#D99A32]/10 px-4 sm:px-6 py-2.5 text-xs text-[#172554]">
          <div className="mx-auto max-w-[1600px] flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 font-medium">
              <Info className="h-4 w-4 text-[#D99A32] shrink-0" />
              The analysis server is waking up from sleep (free Render hosting can take up to ~50
              seconds). You can click <strong>Load Example Analysis</strong> to explore right away.
            </span>
          </div>
        </div>
      )}

      {/* Split-Screen Content */}
      <div className="mx-auto w-full max-w-[1600px] flex-1 grid grid-cols-1 lg:grid-cols-12 gap-0 overflow-x-hidden">
        {/* Left Panel: Original Request Editor (Read-Only when Brief is Loaded) */}
        <section className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-[#E2E8F0] p-5 sm:p-6 flex flex-col gap-4 bg-white">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#172554]">
                  Original Client Request
                </h2>
                {sourceLocked && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#16A34A]/30 bg-[#16A34A]/10 px-2 py-0.5 text-[10px] font-semibold text-[#16A34A]">
                    <Lock className="h-2.5 w-2.5" />
                    Read-Only · Verbatim
                  </span>
                )}
              </div>
              <p className="text-xs text-[#64748B] mt-0.5">
                {sourceLocked
                  ? 'Locked while editing brief items so the source quote record never mutates.'
                  : 'Paste a client email or chat message to run the 9-stage analysis pipeline.'}
              </p>
            </div>
            <div className="flex flex-col items-end gap-1 shrink-0">
              <span className="font-mono text-xs text-[#64748B]">
                {(sourceLocked && brief
                  ? brief.originalRequest.length
                  : requestText.length
                ).toLocaleString()}{' '}
                / 20,000
              </span>
              {brief && (
                <button
                  type="button"
                  onClick={() => setUnlockNewRequest((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[10px] font-semibold text-[#3978E8] hover:border-[#3978E8]/40 transition-colors"
                >
                  {sourceLocked ? (
                    <>
                      <Unlock className="h-2.5 w-2.5" />
                      New Request
                    </>
                  ) : (
                    <>
                      <Lock className="h-2.5 w-2.5" />
                      View Source
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Example Presets */}
          <div className="flex flex-wrap gap-1.5">
            {EXAMPLE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                onClick={() => {
                  if (sourceLocked) setUnlockNewRequest(true);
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
            value={
              sourceLocked && brief
                ? (baselineBrief?.originalRequest ?? brief.originalRequest)
                : requestText
            }
            readOnly={sourceLocked}
            onChange={(e) => {
              if (!sourceLocked) setRequestText(e.target.value);
            }}
            maxLength={20000}
            placeholder="Paste the client's email, chat message, or project request here..."
            className={`w-full flex-1 min-h-[260px] lg:min-h-[380px] resize-none rounded-xl border p-4 text-sm text-[#172554] placeholder:text-[#94A3B8] focus:outline-none leading-relaxed font-mono transition-colors ${
              sourceLocked
                ? 'border-[#E2E8F0] bg-[#F8FAFC]/80 cursor-default select-text'
                : 'border-[#E2E8F0] bg-[#F8FAFC] focus:border-[#3978E8] focus:bg-white'
            }`}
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
                      title={
                        stage.number === 9 && st === 'needs_review'
                          ? 'The Evidence Gate flagged items it could not verify against the original request. Please review them.'
                          : stageStatuses[stage.number]?.message
                      }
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
              {stageStatuses[9]?.status === 'needs_review' && (
                <div className="rounded-xl border border-[#D99A32]/35 bg-[#D99A32]/10 p-3 space-y-1.5 text-xs text-[#172554]">
                  <p className="font-semibold flex items-center gap-1.5 text-[#D99A32]">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    The Evidence Gate flagged items it could not verify against the original
                    request. Please review them.
                  </p>
                  {brief && brief.validationReport.issues.length > 0 && (
                    <ul className="list-disc list-inside space-y-0.5 text-[#64748B]">
                      {brief.validationReport.issues.map((iss, idx) => (
                        <li key={`gate-${iss.itemId ?? 'issue'}-${idx}`}>
                          <strong className="text-[#172554]">
                            {iss.itemId ? `${iss.itemId} (${iss.stage})` : iss.stage}:
                          </strong>{' '}
                          {iss.message}
                        </li>
                      ))}
                    </ul>
                  )}
                  {brief && brief.contradictions.length > 0 && (
                    <ul className="list-disc list-inside space-y-0.5 text-[#64748B]">
                      {brief.contradictions.map((c) => (
                        <li key={`gate-con-${c.id}`}>
                          <strong className="text-[#172554]">{c.id} (Contradiction):</strong>{' '}
                          {c.conflictingStatements[0]} vs. {c.conflictingStatements[1]}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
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
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                                Executive Summary
                              </span>
                              {isItemEdited('overview', 'summary') && <EditedBadge />}
                            </div>
                            <ItemEditActions
                              isEditing={activeEditKey === 'overview:summary'}
                              isEdited={isItemEdited('overview', 'summary')}
                              canRevert={canRevertItem('overview', 'summary')}
                              label="summary"
                              onEdit={() => {
                                setSummaryDraft(brief.overview.summary);
                                setActiveEditKey('overview:summary');
                              }}
                              onSave={saveSummary}
                              onCancel={cancelActiveEdit}
                              onRevert={() => revertItem('overview', 'summary')}
                            />
                          </div>
                          {activeEditKey === 'overview:summary' ? (
                            <textarea
                              value={summaryDraft}
                              onChange={(e) => setSummaryDraft(e.target.value)}
                              rows={3}
                              className="w-full rounded-lg border border-[#3978E8] bg-[#F8FAFC] p-2.5 text-sm text-[#172554] focus:bg-white focus:outline-none"
                            />
                          ) : (
                            <p className="text-sm text-[#64748B] leading-relaxed">
                              {brief.overview.summary}
                            </p>
                          )}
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
                        {brief.validationReport.needsReview && (
                          <p className="text-xs font-medium text-[#172554]">
                            The Evidence Gate flagged items it could not verify against the
                            original request. Please review them.
                          </p>
                        )}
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
                                <strong className="text-[#172554]">
                                  {iss.itemId ? `${iss.itemId} (${iss.stage})` : iss.stage}:
                                </strong>{' '}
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
                      {brief.requirements.map((req) => {
                        const key = `requirement:${req.id}`;
                        const isEditing = activeEditKey === key && reqDraft?.id === req.id;
                        const isEdited = isItemEdited('requirement', req.id);
                        return (
                          <div
                            key={req.id}
                            className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-2.5 shadow-sm"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-xs font-semibold text-[#64748B]">
                                  {req.id}
                                </span>
                                {isEditing && reqDraft ? (
                                  <>
                                    <select
                                      value={reqDraft.category}
                                      onChange={(e) =>
                                        setReqDraft({
                                          ...reqDraft,
                                          category: e.target.value as RequirementCategory,
                                        })
                                      }
                                      className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#172554] focus:border-[#3978E8] focus:outline-none"
                                    >
                                      {['functional', 'non_functional', 'business', 'design', 'technical', 'constraint'].map((c) => (
                                        <option key={c} value={c}>
                                          {c}
                                        </option>
                                      ))}
                                    </select>
                                    <select
                                      value={reqDraft.evidenceStatus}
                                      onChange={(e) =>
                                        setReqDraft({
                                          ...reqDraft,
                                          evidenceStatus: e.target.value as EvidenceStatus,
                                        })
                                      }
                                      className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#172554] focus:border-[#3978E8] focus:outline-none"
                                    >
                                      {['confirmed', 'inferred', 'unsupported', 'needs_review'].map((s) => (
                                        <option key={s} value={s}>
                                          {s}
                                        </option>
                                      ))}
                                    </select>
                                  </>
                                ) : (
                                  <>
                                    <span className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#64748B]">
                                      {req.category}
                                    </span>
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
                                    {isEdited && <EditedBadge />}
                                  </>
                                )}
                              </div>
                              <ItemEditActions
                                isEditing={isEditing}
                                isEdited={isEdited}
                                canRevert={canRevertItem('requirement', req.id)}
                                label={req.id}
                                onEdit={() => {
                                  setReqDraft({ ...req });
                                  setActiveEditKey(key);
                                }}
                                onSave={saveRequirement}
                                onCancel={cancelActiveEdit}
                                onRevert={() => revertItem('requirement', req.id)}
                              />
                            </div>
                            {isEditing && reqDraft ? (
                              <textarea
                                value={reqDraft.description}
                                onChange={(e) =>
                                  setReqDraft({ ...reqDraft, description: e.target.value })
                                }
                                rows={2}
                                className="w-full rounded-lg border border-[#3978E8] bg-[#F8FAFC] p-2.5 text-sm text-[#172554] focus:bg-white focus:outline-none"
                              />
                            ) : (
                              <p className="text-sm font-medium text-[#172554]">{req.description}</p>
                            )}
                            <button
                              onClick={() => handleLocateQuote(req.supportingQuote)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs text-[#3978E8] hover:border-[#3978E8]/40 transition-colors text-left"
                              title="Verbatim source quote (read-only)"
                            >
                              <Quote className="h-3 w-3 shrink-0" />
                              <span>&ldquo;{req.supportingQuote}&rdquo;</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {activeTab === 'ambiguities' && (
                    <div className="space-y-3">
                      {brief.ambiguities.map((amb) => {
                        const key = `ambiguity:${amb.id}`;
                        const isEditing = activeEditKey === key && ambDraft?.id === amb.id;
                        const isEdited = isItemEdited('ambiguity', amb.id);
                        return (
                          <div
                            key={amb.id}
                            className={`rounded-xl border p-4 space-y-2.5 shadow-sm ${
                              amb.resolved
                                ? 'border-[#16A34A]/30 bg-[#16A34A]/5'
                                : 'border-[#E2E8F0] bg-white'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-xs text-[#64748B]">{amb.id}</span>
                                <span className="text-sm font-semibold text-[#D99A32]">
                                  &ldquo;{amb.originalPhrase}&rdquo;
                                </span>
                                {isEdited && <EditedBadge />}
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  onClick={() => toggleAmbiguityResolved(amb.id)}
                                  className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-[11px] font-medium text-[#172554] hover:bg-white"
                                >
                                  {amb.resolved ? 'Resolved ✓' : 'Mark Resolved'}
                                </button>
                                <ItemEditActions
                                  isEditing={isEditing}
                                  isEdited={isEdited}
                                  canRevert={canRevertItem('ambiguity', amb.id)}
                                  label={amb.id}
                                  onEdit={() => {
                                    setAmbDraft({
                                      ...amb,
                                      interpretationsText: amb.possibleInterpretations.join('\n'),
                                    });
                                    setActiveEditKey(key);
                                  }}
                                  onSave={saveAmbiguity}
                                  onCancel={cancelActiveEdit}
                                  onRevert={() => revertItem('ambiguity', amb.id)}
                                />
                              </div>
                            </div>

                            {isEditing && ambDraft ? (
                              <div className="space-y-2">
                                <div className="flex items-center gap-2">
                                  <label className="text-[11px] font-semibold text-[#64748B]">
                                    Priority
                                  </label>
                                  <select
                                    value={ambDraft.priority}
                                    onChange={(e) =>
                                      setAmbDraft({
                                        ...ambDraft,
                                        priority: e.target.value as PriorityLevel,
                                      })
                                    }
                                    className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-xs text-[#172554]"
                                  >
                                    {['critical', 'high', 'medium', 'low'].map((p) => (
                                      <option key={p} value={p}>
                                        {p}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <textarea
                                  value={ambDraft.whyAmbiguous}
                                  onChange={(e) =>
                                    setAmbDraft({ ...ambDraft, whyAmbiguous: e.target.value })
                                  }
                                  rows={2}
                                  placeholder="Why is this phrase ambiguous?"
                                  className="w-full rounded-lg border border-[#3978E8] bg-[#F8FAFC] p-2 text-xs text-[#172554] focus:bg-white focus:outline-none"
                                />
                                <div>
                                  <label className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                                    Possible Interpretations (one per line)
                                  </label>
                                  <textarea
                                    value={ambDraft.interpretationsText}
                                    onChange={(e) =>
                                      setAmbDraft({
                                        ...ambDraft,
                                        interpretationsText: e.target.value,
                                      })
                                    }
                                    rows={3}
                                    className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2 text-xs text-[#172554] focus:border-[#3978E8] focus:bg-white focus:outline-none"
                                  />
                                </div>
                                <input
                                  value={ambDraft.informationNeeded}
                                  onChange={(e) =>
                                    setAmbDraft({
                                      ...ambDraft,
                                      informationNeeded: e.target.value,
                                    })
                                  }
                                  placeholder="Information needed to clarify"
                                  className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs text-[#172554] focus:border-[#3978E8] focus:bg-white focus:outline-none"
                                />
                                <input
                                  value={ambDraft.resolutionNote ?? ''}
                                  onChange={(e) =>
                                    setAmbDraft({
                                      ...ambDraft,
                                      resolutionNote: e.target.value,
                                    })
                                  }
                                  placeholder="Resolution note (optional)"
                                  className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs text-[#172554] focus:border-[#3978E8] focus:bg-white focus:outline-none"
                                />
                              </div>
                            ) : (
                              <>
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
                                {amb.resolutionNote && (
                                  <p className="text-xs text-[#16A34A] font-medium">
                                    Resolution note: {amb.resolutionNote}
                                  </p>
                                )}
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {activeTab === 'missing' && (
                    <div className="space-y-3">
                      {brief.missingDecisions.map((m) => {
                        const key = `missing:${m.id}`;
                        const isEditing = activeEditKey === key && missingDraft?.id === m.id;
                        const isEdited = isItemEdited('missing', m.id);
                        return (
                          <div
                            key={m.id}
                            className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-2 shadow-sm"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <FileSearch className="h-4 w-4 text-[#3978E8]" />
                                {!isEditing && (
                                  <span className="text-sm font-semibold text-[#172554]">
                                    {m.missingDecision}
                                  </span>
                                )}
                                <span className="rounded-full bg-[#3978E8]/10 border border-[#3978E8]/20 px-2 py-0.5 text-[11px] font-semibold uppercase text-[#3978E8]">
                                  {isEditing && missingDraft ? missingDraft.priority : m.priority}
                                </span>
                                {isEdited && <EditedBadge />}
                              </div>
                              <ItemEditActions
                                isEditing={isEditing}
                                isEdited={isEdited}
                                canRevert={canRevertItem('missing', m.id)}
                                label={m.id}
                                onEdit={() => {
                                  setMissingDraft({ ...m });
                                  setActiveEditKey(key);
                                }}
                                onSave={saveMissingDecision}
                                onCancel={cancelActiveEdit}
                                onRevert={() => revertItem('missing', m.id)}
                              />
                            </div>
                            {isEditing && missingDraft ? (
                              <div className="space-y-2">
                                <div className="flex gap-2">
                                  <input
                                    value={missingDraft.missingDecision}
                                    onChange={(e) =>
                                      setMissingDraft({
                                        ...missingDraft,
                                        missingDecision: e.target.value,
                                      })
                                    }
                                    placeholder="Missing decision title"
                                    className="flex-1 rounded-lg border border-[#3978E8] bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-semibold text-[#172554] focus:bg-white focus:outline-none"
                                  />
                                  <select
                                    value={missingDraft.priority}
                                    onChange={(e) =>
                                      setMissingDraft({
                                        ...missingDraft,
                                        priority: e.target.value as PriorityLevel,
                                      })
                                    }
                                    className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-xs text-[#172554]"
                                  >
                                    {['critical', 'high', 'medium', 'low'].map((p) => (
                                      <option key={p} value={p}>
                                        {p}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <textarea
                                  value={missingDraft.whyItMatters}
                                  onChange={(e) =>
                                    setMissingDraft({
                                      ...missingDraft,
                                      whyItMatters: e.target.value,
                                    })
                                  }
                                  rows={2}
                                  placeholder="Why it matters"
                                  className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2 text-xs text-[#172554] focus:border-[#3978E8] focus:bg-white focus:outline-none"
                                />
                                <textarea
                                  value={missingDraft.impactIfUnresolved}
                                  onChange={(e) =>
                                    setMissingDraft({
                                      ...missingDraft,
                                      impactIfUnresolved: e.target.value,
                                    })
                                  }
                                  rows={2}
                                  placeholder="Impact if unresolved"
                                  className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2 text-xs text-[#172554] focus:border-[#3978E8] focus:bg-white focus:outline-none"
                                />
                                <input
                                  value={missingDraft.recommendedQuestion}
                                  onChange={(e) =>
                                    setMissingDraft({
                                      ...missingDraft,
                                      recommendedQuestion: e.target.value,
                                    })
                                  }
                                  placeholder="Recommended clarification question"
                                  className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs text-[#172554] focus:border-[#3978E8] focus:bg-white focus:outline-none"
                                />
                              </div>
                            ) : (
                              <>
                                <p className="text-xs text-[#64748B]">{m.whyItMatters}</p>
                                <p className="text-xs text-[#64748B]">
                                  <strong className="text-[#172554]">Impact if unresolved:</strong>{' '}
                                  {m.impactIfUnresolved}
                                </p>
                                <p className="text-xs text-[#3978E8] font-medium">
                                  <strong>Suggested question:</strong> {m.recommendedQuestion}
                                </p>
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {activeTab === 'contradictions' && (
                    <div className="space-y-3">
                      {brief.contradictions.length === 0 ? (
                        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 text-sm text-[#64748B]">
                          No contradictions detected.
                        </div>
                      ) : (
                        brief.contradictions.map((c) => {
                          const key = `contradiction:${c.id}`;
                          const isEditing = activeEditKey === key && contraDraft?.id === c.id;
                          const isEdited = isItemEdited('contradiction', c.id);
                          return (
                            <div
                              key={c.id}
                              className="rounded-xl border border-[#DC5555]/30 bg-white p-4 space-y-2.5 shadow-sm"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2 text-[#DC5555] font-semibold text-sm">
                                  <AlertTriangle className="h-4 w-4 shrink-0" />
                                  {!isEditing && (
                                    <span>
                                      {c.conflictingStatements[0]} vs. {c.conflictingStatements[1]}
                                    </span>
                                  )}
                                  <span className="rounded-full border border-[#DC5555]/25 bg-[#DC5555]/10 px-2 py-0.5 text-[10px] font-semibold uppercase">
                                    {isEditing && contraDraft
                                      ? contraDraft.severity.replace('_', ' ')
                                      : c.severity.replace('_', ' ')}
                                  </span>
                                  {isEdited && <EditedBadge />}
                                </div>
                                <ItemEditActions
                                  isEditing={isEditing}
                                  isEdited={isEdited}
                                  canRevert={canRevertItem('contradiction', c.id)}
                                  label={c.id}
                                  onEdit={() => {
                                    setContraDraft({
                                      ...c,
                                      conflictingStatements: [
                                        c.conflictingStatements[0],
                                        c.conflictingStatements[1],
                                      ],
                                    });
                                    setActiveEditKey(key);
                                  }}
                                  onSave={saveContradiction}
                                  onCancel={cancelActiveEdit}
                                  onRevert={() => revertItem('contradiction', c.id)}
                                />
                              </div>

                              {isEditing && contraDraft ? (
                                <div className="space-y-2">
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    <input
                                      value={contraDraft.conflictingStatements[0]}
                                      onChange={(e) =>
                                        setContraDraft({
                                          ...contraDraft,
                                          conflictingStatements: [
                                            e.target.value,
                                            contraDraft.conflictingStatements[1],
                                          ],
                                        })
                                      }
                                      placeholder="Statement A"
                                      className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs text-[#172554] focus:border-[#3978E8] focus:bg-white focus:outline-none"
                                    />
                                    <input
                                      value={contraDraft.conflictingStatements[1]}
                                      onChange={(e) =>
                                        setContraDraft({
                                          ...contraDraft,
                                          conflictingStatements: [
                                            contraDraft.conflictingStatements[0],
                                            e.target.value,
                                          ],
                                        })
                                      }
                                      placeholder="Statement B"
                                      className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs text-[#172554] focus:border-[#3978E8] focus:bg-white focus:outline-none"
                                    />
                                  </div>
                                  <select
                                    value={contraDraft.severity}
                                    onChange={(e) =>
                                      setContraDraft({
                                        ...contraDraft,
                                        severity: e.target.value as ContradictionItem['severity'],
                                      })
                                    }
                                    className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-xs text-[#172554]"
                                  >
                                    <option value="direct_conflict">direct_conflict</option>
                                    <option value="potential_conflict">potential_conflict</option>
                                  </select>
                                  <textarea
                                    value={contraDraft.whyConflict}
                                    onChange={(e) =>
                                      setContraDraft({
                                        ...contraDraft,
                                        whyConflict: e.target.value,
                                      })
                                    }
                                    rows={2}
                                    placeholder="Why they conflict"
                                    className="w-full rounded-lg border border-[#3978E8] bg-[#F8FAFC] p-2 text-xs text-[#172554] focus:bg-white focus:outline-none"
                                  />
                                  <input
                                    value={contraDraft.clarificationNeeded}
                                    onChange={(e) =>
                                      setContraDraft({
                                        ...contraDraft,
                                        clarificationNeeded: e.target.value,
                                      })
                                    }
                                    placeholder="Clarification needed"
                                    className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs text-[#172554] focus:border-[#3978E8] focus:bg-white focus:outline-none"
                                  />
                                </div>
                              ) : (
                                <>
                                  <p className="text-xs text-[#64748B]">{c.whyConflict}</p>
                                  <p className="text-xs font-medium text-[#3978E8]">
                                    Clarification needed: {c.clarificationNeeded}
                                  </p>
                                </>
                              )}

                              <div className="flex flex-wrap gap-2">
                                {c.sourceQuotes.map((q) => (
                                  <button
                                    key={q}
                                    onClick={() => handleLocateQuote(q)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-[#DC5555]/25 bg-[#DC5555]/5 px-2.5 py-1 text-xs text-[#DC5555] hover:border-[#DC5555]"
                                    title="Verbatim source quote (read-only)"
                                  >
                                    <Quote className="h-3 w-3" />
                                    &ldquo;{q}&rdquo;
                                  </button>
                                ))}
                              </div>
                            </div>
                          );
                        })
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
                              const key = `dependency:${dep.id}`;
                              const isEditing = activeEditKey === key && depDraft?.id === dep.id;
                              const isEdited = isItemEdited('dependency', dep.id);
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
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                      <span className="font-mono text-[11px] font-semibold text-[#64748B]">
                                        {dep.id}
                                      </span>
                                      {isEdited && <EditedBadge />}
                                    </div>
                                    <ItemEditActions
                                      isEditing={isEditing}
                                      isEdited={isEdited}
                                      canRevert={canRevertItem('dependency', dep.id)}
                                      label={dep.id}
                                      onEdit={() => {
                                        setDepDraft({ ...dep });
                                        setActiveEditKey(key);
                                      }}
                                      onSave={saveDependency}
                                      onCancel={cancelActiveEdit}
                                      onRevert={() => revertItem('dependency', dep.id)}
                                    />
                                  </div>

                                  {isEditing && depDraft ? (
                                    <div className="space-y-2">
                                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                        <input
                                          value={depDraft.sourceRequirement}
                                          onChange={(e) =>
                                            setDepDraft({
                                              ...depDraft,
                                              sourceRequirement: e.target.value,
                                            })
                                          }
                                          placeholder="Source requirement"
                                          className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs text-[#172554] focus:border-[#3978E8] focus:outline-none"
                                        />
                                        <select
                                          value={depDraft.dependencyType}
                                          onChange={(e) =>
                                            setDepDraft({
                                              ...depDraft,
                                              dependencyType: e.target.value as DependencyType,
                                            })
                                          }
                                          className="rounded-lg border border-[#E2E8F0] bg-white px-2 py-1 text-xs text-[#172554]"
                                        >
                                          <option value="explicit">explicit</option>
                                          <option value="potential">potential</option>
                                          <option value="optional_recommendation">
                                            optional_recommendation
                                          </option>
                                        </select>
                                        <input
                                          value={depDraft.dependentComponent}
                                          onChange={(e) =>
                                            setDepDraft({
                                              ...depDraft,
                                              dependentComponent: e.target.value,
                                            })
                                          }
                                          placeholder="Dependent component"
                                          className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs text-[#172554] focus:border-[#3978E8] focus:outline-none"
                                        />
                                      </div>
                                      <textarea
                                        value={depDraft.rationale}
                                        onChange={(e) =>
                                          setDepDraft({ ...depDraft, rationale: e.target.value })
                                        }
                                        rows={2}
                                        placeholder="Rationale"
                                        className="w-full rounded-lg border border-[#3978E8] bg-white p-2 text-xs text-[#172554] focus:outline-none"
                                      />
                                      <input
                                        value={depDraft.unresolvedScopeDecision ?? ''}
                                        onChange={(e) =>
                                          setDepDraft({
                                            ...depDraft,
                                            unresolvedScopeDecision: e.target.value,
                                          })
                                        }
                                        placeholder="Unresolved scope decision (optional)"
                                        className="w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs text-[#172554] focus:border-[#3978E8] focus:outline-none"
                                      />
                                    </div>
                                  ) : (
                                    <>
                                      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                                        <span className="inline-flex items-center rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-semibold text-[#172554] shadow-sm">
                                          {dep.sourceRequirement}
                                        </span>
                                        <div className="flex items-center gap-1.5 text-[#3978E8]">
                                          <span className="hidden sm:inline-block h-px w-6 bg-[#3978E8]/50" />
                                          <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                                          <span
                                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${badgeColor}`}
                                          >
                                            {dep.dependencyType.replace('_', ' ')}
                                          </span>
                                        </div>
                                        <span className="inline-flex items-center rounded-lg border border-[#69B9AD]/40 bg-white px-2.5 py-1 text-xs font-semibold text-[#172554] shadow-sm">
                                          {dep.dependentComponent}
                                        </span>
                                      </div>
                                      <p className="text-xs text-[#64748B]">{dep.rationale}</p>
                                      {dep.unresolvedScopeDecision && (
                                        <p className="text-xs font-medium text-[#D99A32]">
                                          Unresolved: {dep.unresolvedScopeDecision}
                                        </p>
                                      )}
                                    </>
                                  )}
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

                      {brief.deliverables.map((del) => {
                        const key = `deliverable:${del.id}`;
                        const isEditing = activeEditKey === key && delDraft?.id === del.id;
                        const isEdited = isItemEdited('deliverable', del.id);
                        return (
                          <div
                            key={del.id}
                            className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-2.5 shadow-sm"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2.5">
                                <input
                                  type="checkbox"
                                  checked={del.completed}
                                  onChange={() => toggleDeliverableComplete(del.id)}
                                  className="h-4 w-4 rounded border-[#E2E8F0] text-[#3978E8]"
                                />
                                {isEditing && delDraft ? (
                                  <>
                                    <input
                                      value={delDraft.title}
                                      onChange={(e) =>
                                        setDelDraft({ ...delDraft, title: e.target.value })
                                      }
                                      className="rounded-md border border-[#3978E8] bg-[#F8FAFC] px-2 py-0.5 text-sm font-semibold text-[#172554] focus:bg-white focus:outline-none"
                                    />
                                    <select
                                      value={delDraft.classification}
                                      onChange={(e) =>
                                        setDelDraft({
                                          ...delDraft,
                                          classification: e.target
                                            .value as DeliverableClassification,
                                        })
                                      }
                                      className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] text-[#172554]"
                                    >
                                      <option value="confirmed">confirmed</option>
                                      <option value="proposed">proposed</option>
                                      <option value="unresolved">unresolved</option>
                                    </select>
                                  </>
                                ) : (
                                  <>
                                    <span
                                      className={`text-sm font-semibold ${
                                        del.completed
                                          ? 'line-through text-[#94A3B8]'
                                          : 'text-[#172554]'
                                      }`}
                                    >
                                      {del.title}
                                    </span>
                                    <span className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#64748B]">
                                      {del.classification}
                                    </span>
                                    {isEdited && <EditedBadge />}
                                  </>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5">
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
                                <ItemEditActions
                                  isEditing={isEditing}
                                  isEdited={isEdited}
                                  canRevert={canRevertItem('deliverable', del.id)}
                                  label={del.id}
                                  onEdit={() => {
                                    setDelDraft(structuredClone(del));
                                    setActiveEditKey(key);
                                  }}
                                  onSave={saveDeliverable}
                                  onCancel={cancelActiveEdit}
                                  onRevert={() => revertItem('deliverable', del.id)}
                                />
                                <button
                                  onClick={() => removeDeliverable(del.id)}
                                  className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-1 text-[#64748B] hover:text-[#DC5555]"
                                  title="Remove deliverable"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            </div>

                            {isEditing && delDraft ? (
                              <textarea
                                value={delDraft.description}
                                onChange={(e) =>
                                  setDelDraft({ ...delDraft, description: e.target.value })
                                }
                                rows={2}
                                className="w-full rounded-lg border border-[#3978E8] bg-[#F8FAFC] p-2 text-xs text-[#172554] focus:bg-white focus:outline-none"
                              />
                            ) : (
                              <p className="text-xs text-[#64748B]">{del.description}</p>
                            )}

                            <div className="pt-1 space-y-1.5">
                              <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                                <ListChecks className="h-3.5 w-3.5" />
                                Acceptance Criteria
                              </div>
                              {del.acceptanceCriteria.map((ac) => {
                                const isAcEditing =
                                  editingCriterion?.delId === del.id &&
                                  editingCriterion?.acId === ac.id;
                                return (
                                  <div
                                    key={ac.id}
                                    className="flex items-center justify-between gap-2 pl-4 text-xs text-[#172554]"
                                  >
                                    {isAcEditing ? (
                                      <div className="flex flex-1 gap-1.5">
                                        <input
                                          value={editingCriterion.text}
                                          onChange={(e) =>
                                            setEditingCriterion({
                                              ...editingCriterion,
                                              text: e.target.value,
                                            })
                                          }
                                          className="flex-1 rounded-md border border-[#3978E8] bg-[#F8FAFC] px-2 py-0.5 text-xs focus:bg-white focus:outline-none"
                                        />
                                        <button
                                          onClick={saveCriterion}
                                          className="rounded-md bg-[#16A34A]/15 px-2 py-0.5 text-[11px] font-semibold text-[#16A34A]"
                                        >
                                          Save
                                        </button>
                                        <button
                                          onClick={() => setEditingCriterion(null)}
                                          className="rounded-md border border-[#E2E8F0] px-2 py-0.5 text-[11px] text-[#64748B]"
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    ) : (
                                      <>
                                        <span>
                                          • {ac.criterion}{' '}
                                          {ac.isProposed && (
                                            <span className="text-[#D99A32] font-medium">
                                              (Proposed)
                                            </span>
                                          )}
                                        </span>
                                        <div className="inline-flex items-center gap-1 shrink-0">
                                          <button
                                            onClick={() =>
                                              setEditingCriterion({
                                                delId: del.id,
                                                acId: ac.id,
                                                text: ac.criterion,
                                              })
                                            }
                                            className="text-[#94A3B8] hover:text-[#3978E8]"
                                            title="Edit criterion"
                                          >
                                            <Pencil className="h-3 w-3" />
                                          </button>
                                          <button
                                            onClick={() => removeAcceptanceCriterion(del.id, ac.id)}
                                            className="text-[#94A3B8] hover:text-[#DC5555]"
                                            title="Remove criterion"
                                          >
                                            <Trash2 className="h-3 w-3" />
                                          </button>
                                        </div>
                                      </>
                                    )}
                                  </div>
                                );
                              })}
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
                        );
                      })}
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

                      {brief.clientQuestions.map((q) => {
                        const key = `question:${q.id}`;
                        const isEditing = activeEditKey === key && questionDraft?.id === q.id;
                        const isEdited = isItemEdited('question', q.id);
                        return (
                          <div
                            key={q.id}
                            className={`rounded-xl border p-4 space-y-2 shadow-sm ${
                              q.answered
                                ? 'border-[#16A34A]/30 bg-[#16A34A]/5'
                                : 'border-[#E2E8F0] bg-white'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3978E8]">
                                  <HelpCircle className="h-3.5 w-3.5" />
                                  {q.priority.replace('_', ' ')} · {q.relatedTopic}
                                </span>
                                {isEdited && <EditedBadge />}
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  onClick={() => toggleQuestionAnswered(q.id)}
                                  className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-[11px] font-medium text-[#64748B] hover:text-[#172554]"
                                >
                                  {q.answered ? 'Answered ✓' : 'Mark Answered'}
                                </button>
                                <ItemEditActions
                                  isEditing={isEditing}
                                  isEdited={isEdited}
                                  canRevert={canRevertItem('question', q.id)}
                                  label={q.id}
                                  onEdit={() => {
                                    setQuestionDraft({ ...q });
                                    setActiveEditKey(key);
                                  }}
                                  onSave={saveQuestion}
                                  onCancel={cancelActiveEdit}
                                  onRevert={() => revertItem('question', q.id)}
                                />
                                <button
                                  onClick={() => handleCopy(q.question, q.id, 'Copied question')}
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
                            {isEditing && questionDraft ? (
                              <div className="space-y-2">
                                <div className="flex flex-col sm:flex-row gap-2">
                                  <select
                                    value={questionDraft.priority}
                                    onChange={(e) =>
                                      setQuestionDraft({
                                        ...questionDraft,
                                        priority: e.target.value as QuestionPriority,
                                      })
                                    }
                                    className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-xs text-[#172554]"
                                  >
                                    <option value="critical_blocker">critical_blocker</option>
                                    <option value="important_scope">important_scope</option>
                                    <option value="timeline_budget">timeline_budget</option>
                                    <option value="optional_enhancement">
                                      optional_enhancement
                                    </option>
                                  </select>
                                  <input
                                    value={questionDraft.relatedTopic}
                                    onChange={(e) =>
                                      setQuestionDraft({
                                        ...questionDraft,
                                        relatedTopic: e.target.value,
                                      })
                                    }
                                    placeholder="Related topic"
                                    className="flex-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs text-[#172554] focus:border-[#3978E8] focus:bg-white focus:outline-none"
                                  />
                                </div>
                                <textarea
                                  value={questionDraft.question}
                                  onChange={(e) =>
                                    setQuestionDraft({
                                      ...questionDraft,
                                      question: e.target.value,
                                    })
                                  }
                                  rows={2}
                                  className="w-full rounded-lg border border-[#3978E8] bg-[#F8FAFC] p-2 text-sm text-[#172554] focus:bg-white focus:outline-none"
                                />
                                <input
                                  value={questionDraft.rationale}
                                  onChange={(e) =>
                                    setQuestionDraft({
                                      ...questionDraft,
                                      rationale: e.target.value,
                                    })
                                  }
                                  placeholder="Why ask this question?"
                                  className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs text-[#172554] focus:border-[#3978E8] focus:bg-white focus:outline-none"
                                />
                                <input
                                  value={questionDraft.clientAnswer ?? ''}
                                  onChange={(e) =>
                                    setQuestionDraft({
                                      ...questionDraft,
                                      clientAnswer: e.target.value,
                                    })
                                  }
                                  placeholder="Record client answer (optional)"
                                  className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs text-[#172554] focus:border-[#3978E8] focus:bg-white focus:outline-none"
                                />
                              </div>
                            ) : (
                              <>
                                <p className="text-sm font-medium text-[#172554]">{q.question}</p>
                                <p className="text-xs text-[#64748B]">{q.rationale}</p>
                                {q.clientAnswer && (
                                  <p className="text-xs font-medium text-[#16A34A]">
                                    Client answer: {q.clientAnswer}
                                  </p>
                                )}
                              </>
                            )}
                          </div>
                        );
                      })}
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
      <ToastNotification message={toastMessage} />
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
