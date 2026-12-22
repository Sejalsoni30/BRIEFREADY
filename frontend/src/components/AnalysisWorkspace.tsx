import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Cloud,
  CloudOff,
  Copy,
  Download,
  ExternalLink,
  History,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Clock,
  HelpCircle,
  Layers,
  MessageSquare,
  Pencil,
  Play,
  Plus,
  Quote,
  Radar,
  RotateCcw,
  Save,
  Scale,
  Share2,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  FileSearch,
  GitBranch,
  ListChecks,
  Lock,
  Unlock,
  X,
  XCircle,
  Info,
} from 'lucide-react';
import BriefReadyLogo from './BriefReadyLogo.js';
import ThemeToggle from './ThemeToggle.js';
import WorkspaceModeSwitcher, { type WorkspaceMode } from './WorkspaceModeSwitcher.js';
import type { ThemeMode } from '../lib/theme.js';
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
  ProjectVersionSummary,
  QuestionPriority,
  RequirementCategory,
  ResolutionStatus,
  ScopeComparisonResult,
} from '@briefready/shared';
import { EXAMPLE_PRESETS, DEMO_EXAMPLE_BRIEF } from '../data/examplePresets.js';
import { apiUrl } from '../lib/api.js';
import {
  evaluateStage9State,
  getContradictionResolutionOptions,
  isContradictionOpen,
  isMissingOpen,
  recalculateClarityOverview,
  withRecalculatedClarity,
  type ContradictionResolutionOption,
} from '../lib/briefResolution.js';
import {
  compareCloudVersions,
  createCloudProject,
  createCloudShare,
  createCloudVersion,
  getCloudVersion,
  listCloudVersions,
  loadActiveProjectState,
  loadLocalProjectsIndex,
  removeLocalProjectRef,
  saveActiveProjectState,
  updateCloudVersion,
  upsertLocalProjectRef,
  type ActiveProjectState,
  type LocalProjectRef,
} from '../lib/projectApi.js';

type CloudSyncStatus = 'idle' | 'saving' | 'synced' | 'error';

interface AnalysisWorkspaceProps {
  initialBrief: ProjectBrief | null;
  backendHealthy: boolean | null;
  backendWaking?: boolean;
  dbConfigured?: boolean;
  theme: ThemeMode;
  onToggleTheme: () => void;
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

const CLIENT_MODE_TABS: DashboardTab[] = [
  'overview',
  'requirements',
  'contradictions',
  'deliverables',
  'questions',
];

export default function AnalysisWorkspace({
  initialBrief,
  backendHealthy,
  backendWaking = false,
  dbConfigured = false,
  theme,
  onToggleTheme,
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
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>(() => {
    try {
      const saved = localStorage.getItem('briefready_workspace_mode');
      if (saved === 'freelancer' || saved === 'client' || saved === 'judge') {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return 'freelancer';
  });
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [stageStatuses, setStageStatuses] = useState<Record<number, PipelineStageStatus>>(
    createInitialStageStatuses
  );
  const [hasPipelineRun, setHasPipelineRun] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [highlightedQuote, setHighlightedQuote] = useState<string | null>(null);
  const [expandedContradictions, setExpandedContradictions] = useState<Record<string, boolean>>({});
  const [pulsingContradictionId, setPulsingContradictionId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [unlockNewRequest, setUnlockNewRequest] = useState(false);
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>('idle');
  const [activeProject, setActiveProject] = useState<ActiveProjectState | null>(() =>
    initialBrief ? null : loadActiveProjectState()
  );
  const [savedProjects, setSavedProjects] = useState<LocalProjectRef[]>(() =>
    loadLocalProjectsIndex()
  );
  const [projectVersions, setProjectVersions] = useState<ProjectVersionSummary[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [shareModalUrl, setShareModalUrl] = useState<string | null>(null);
  const [shareLoading, setShareLoading] = useState(false);
  const [savingNewVersion, setSavingNewVersion] = useState(false);
  const [compareFromVer, setCompareFromVer] = useState<number>(1);
  const [compareToVer, setCompareToVer] = useState<number>(2);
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

  // Load version list when an active cloud project is restored/selected
  useEffect(() => {
    if (!activeProject) {
      setProjectVersions([]);
      return;
    }
    saveActiveProjectState(activeProject);
    listCloudVersions(activeProject.projectId, activeProject.editToken)
      .then((res) => {
        setProjectVersions(res.versions);
        if (res.versions.length >= 2) {
          setCompareFromVer(res.versions[0].version);
          setCompareToVer(res.versions[res.versions.length - 1].version);
        }
        setCloudStatus('synced');
      })
      .catch(() => {
        // Keep local copy safely usable if backend is waking up
      });
  }, [activeProject?.projectId, activeProject?.version]);

  // Debounced auto-sync inline edits to the active saved project version via backend
  useEffect(() => {
    if (!activeProject || !brief || !baselineBrief || baselineBrief.id !== brief.id) {
      return;
    }
    if (!cloudSyncReadyRef.current) {
      cloudSyncReadyRef.current = true;
      return;
    }

    if (cloudSaveTimerRef.current) window.clearTimeout(cloudSaveTimerRef.current);
    cloudSaveTimerRef.current = window.setTimeout(async () => {
      setCloudStatus('saving');
      try {
        const updated = await updateCloudVersion(
          activeProject.projectId,
          activeProject.version,
          activeProject.editToken,
          { brief, editedMap }
        );
        setSavedProjects(
          upsertLocalProjectRef({
            projectId: activeProject.projectId,
            editToken: activeProject.editToken,
            title: updated.title,
            latestVersion: Math.max(
              activeProject.version,
              projectVersions.length || activeProject.version
            ),
            updatedAt: updated.updatedAt,
          })
        );
        setCloudStatus('synced');
      } catch {
        setCloudStatus('error');
      }
    }, 1000);

    return () => {
      if (cloudSaveTimerRef.current) window.clearTimeout(cloudSaveTimerRef.current);
    };
  }, [brief, editedMap]);

  // Step 2: Save project (creates version 1 in Firestore via backend when dbConfigured; saves locally otherwise to avoid 503 errors)
  const handleSaveProject = async () => {
    if (!brief || !baselineBrief) return;
    if (!dbConfigured) {
      try {
        localStorage.setItem('briefready_saved_brief', JSON.stringify(brief));
        localStorage.setItem(`briefready_baseline_${brief.id}`, JSON.stringify(baselineBrief));
        localStorage.setItem(`briefready_edits_${brief.id}`, JSON.stringify(editedMap));
      } catch {
        // Ignore storage quota errors
      }
      setCloudStatus('idle');
      showToast(
        'Saved locally in browser · Add FIREBASE_SERVICE_ACCOUNT_JSON on Render to enable Firestore cloud save'
      );
      return;
    }
    setCloudStatus('saving');
    try {
      const created = await createCloudProject({ brief, baseline: baselineBrief, editedMap });
      const nextActive: ActiveProjectState = {
        projectId: created.projectId,
        editToken: created.editToken,
        version: created.version,
      };
      cloudSyncReadyRef.current = false;
      setActiveProject(nextActive);
      saveActiveProjectState(nextActive);
      setBrief({ ...brief, id: created.projectId });
      setBaselineBrief({ ...baselineBrief, id: created.projectId });
      setSavedProjects(
        upsertLocalProjectRef({
          projectId: created.projectId,
          editToken: created.editToken,
          title: created.title,
          latestVersion: 1,
          updatedAt: created.updatedAt,
        })
      );
      setCloudStatus('synced');
      showToast('Project saved to Firestore (v1)');
    } catch (err: unknown) {
      setCloudStatus('error');
      showToast(err instanceof Error ? err.message : 'Could not save project');
    }
  };

  const handleOpenSavedProject = async (ref: LocalProjectRef, version?: number) => {
    setHistoryOpen(false);
    try {
      const targetVersion = version ?? ref.latestVersion;
      const loaded = await getCloudVersion(ref.projectId, targetVersion, ref.editToken);
      cloudSyncReadyRef.current = false;
      setBrief(loaded.brief);
      setBaselineBrief(loaded.baseline);
      setEditedMap(loaded.editedMap ?? {});
      setRequestText(loaded.originalRequest);
      setActiveProject({
        projectId: ref.projectId,
        editToken: ref.editToken,
        version: loaded.version,
      });
      setUnlockNewRequest(false);
      cancelActiveEdit();
      setHasPipelineRun(false);
      setActiveTab('overview');
      setCloudStatus('synced');
      showToast(`Loaded "${loaded.title}" (v${loaded.version})`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Could not load project');
    }
  };

  const handleForgetLocalProject = (projectId: string) => {
    setSavedProjects(removeLocalProjectRef(projectId));
    if (activeProject?.projectId === projectId) {
      setActiveProject(null);
      saveActiveProjectState(null);
    }
    showToast('Removed project from this browser list');
  };

  // Step 3: Analyze updated request, save as version N+1, and compare against previous version
  const handleSaveNewVersionAndCompare = async () => {
    if (!activeProject || updatedRequestText.trim().length < 10) {
      setCompareError('Enter at least 10 characters for the updated client request.');
      return;
    }
    setSavingNewVersion(true);
    setCompareError(null);
    try {
      // Run the 9-stage pipeline on the updated request
      const analyzeRes = await fetch(apiUrl('/api/analyze'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestText: updatedRequestText }),
      });
      if (!analyzeRes.ok) {
        const err = (await analyzeRes.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || `Analysis failed (HTTP ${analyzeRes.status})`);
      }
      const newBrief = (await analyzeRes.json()) as ProjectBrief;

      // Save as next version in Firestore via backend
      const savedVer = await createCloudVersion(activeProject.projectId, activeProject.editToken, {
        brief: newBrief,
        baseline: newBrief,
        editedMap: {},
      });

      const previousVersion = activeProject.version;
      setSavedProjects(
        upsertLocalProjectRef({
          projectId: activeProject.projectId,
          editToken: activeProject.editToken,
          title: savedVer.title,
          latestVersion: savedVer.version,
          updatedAt: savedVer.updatedAt,
        })
      );

      // Refresh versions list & compare previous vs new version from Firestore
      const verList = await listCloudVersions(activeProject.projectId, activeProject.editToken);
      setProjectVersions(verList.versions);
      setCompareFromVer(previousVersion);
      setCompareToVer(savedVer.version);

      const cmpRes = await compareCloudVersions(
        activeProject.projectId,
        activeProject.editToken,
        previousVersion,
        savedVer.version
      );
      setCompareResult(cmpRes.comparison);
      showToast(`Saved version ${savedVer.version} & compared with v${previousVersion}`);
    } catch (err: unknown) {
      setCompareError(err instanceof Error ? err.message : 'Failed to save new version');
    } finally {
      setSavingNewVersion(false);
    }
  };

  const handleCompareSavedVersions = async () => {
    if (!activeProject || compareFromVer === compareToVer) {
      setCompareError('Choose two different saved versions to compare.');
      return;
    }
    setCompareLoading(true);
    setCompareError(null);
    try {
      const res = await compareCloudVersions(
        activeProject.projectId,
        activeProject.editToken,
        compareFromVer,
        compareToVer
      );
      setCompareResult(res.comparison);
      showToast(`Compared v${compareFromVer} vs v${compareToVer} from Firestore`);
    } catch (err: unknown) {
      setCompareError(err instanceof Error ? err.message : 'Comparison failed');
    } finally {
      setCompareLoading(false);
    }
  };

  // Step 4: Create a public read-only share link via backend
  const handleCreateShareLink = async () => {
    if (!activeProject) {
      showToast('Click "Save project" first to generate a share link');
      return;
    }
    setShareLoading(true);
    try {
      const share = await createCloudShare(
        activeProject.projectId,
        activeProject.version,
        activeProject.editToken
      );
      const url = `${window.location.origin}/share/${share.shareId}`;
      setShareModalUrl(url);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Could not create share link');
    } finally {
      setShareLoading(false);
    }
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

  const applyNewBriefSession = (data: ProjectBrief) => {
    const normalized: ProjectBrief = structuredClone(data);
    const baseClone = structuredClone(normalized);
    cloudSyncReadyRef.current = false;
    setBrief(normalized);
    setBaselineBrief(baseClone);
    setEditedMap({});
    setActiveProject(null);
    saveActiveProjectState(null);
    setProjectVersions([]);
    setRequestText(normalized.originalRequest);
    setUnlockNewRequest(false);
    cancelActiveEdit();
    try {
      localStorage.setItem(`briefready_baseline_${normalized.id}`, JSON.stringify(baseClone));
      localStorage.setItem(`briefready_edits_${normalized.id}`, JSON.stringify({}));
    } catch {
      // Ignore storage quota errors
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
    let nextBrief: ProjectBrief | null = null;
    if (section === 'overview' && id === 'summary') {
      nextBrief = {
        ...brief,
        overview: { ...brief.overview, summary: baselineBrief.overview.summary },
      };
    } else if (section === 'requirement') {
      const orig = baselineBrief.requirements.find((r) => r.id === id);
      if (!orig) return;
      nextBrief = {
        ...brief,
        requirements: brief.requirements.map((r) => (r.id === id ? structuredClone(orig) : r)),
      };
    } else if (section === 'ambiguity') {
      const orig = baselineBrief.ambiguities.find((a) => a.id === id);
      if (!orig) return;
      nextBrief = {
        ...brief,
        ambiguities: brief.ambiguities.map((a) => (a.id === id ? structuredClone(orig) : a)),
      };
    } else if (section === 'missing') {
      const orig = baselineBrief.missingDecisions.find((m) => m.id === id);
      if (!orig) return;
      nextBrief = {
        ...brief,
        missingDecisions: brief.missingDecisions.map((m) =>
          m.id === id ? structuredClone(orig) : m
        ),
      };
    } else if (section === 'contradiction') {
      const orig = baselineBrief.contradictions.find((c) => c.id === id);
      if (!orig) return;
      nextBrief = {
        ...brief,
        contradictions: brief.contradictions.map((c) =>
          c.id === id ? structuredClone(orig) : c
        ),
      };
    } else if (section === 'dependency') {
      const orig = baselineBrief.dependencies.find((d) => d.id === id);
      if (!orig) return;
      nextBrief = {
        ...brief,
        dependencies: brief.dependencies.map((d) => (d.id === id ? structuredClone(orig) : d)),
      };
    } else if (section === 'deliverable') {
      const orig = baselineBrief.deliverables.find((d) => d.id === id);
      if (!orig) return;
      nextBrief = {
        ...brief,
        deliverables: brief.deliverables.map((d) => (d.id === id ? structuredClone(orig) : d)),
      };
    } else if (section === 'question') {
      const orig = baselineBrief.clientQuestions.find((q) => q.id === id);
      if (!orig) return;
      nextBrief = {
        ...brief,
        clientQuestions: brief.clientQuestions.map((q) =>
          q.id === id ? structuredClone(orig) : q
        ),
      };
    }
    if (nextBrief) {
      setBrief(withRecalculatedClarity(nextBrief));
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
              applyNewBriefSession(data);
              setActiveTab('overview');
              showToast('Analysis complete — click Save project to persist to Firestore');
            }
          }
        }
      } else {
        const data = (await response.json()) as ProjectBrief;
        applyNewBriefSession(data);
        setActiveTab('overview');
        showToast('Analysis complete — click Save project to persist to Firestore');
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
    setExpandedContradictions({});
    setPulsingContradictionId(null);
    setAskResponse(null);
    setAskError(null);
    setCompareResult(null);
    setCompareError(null);
    setUpdatedRequestText('');
    const evalState = evaluateStage9State(DEMO_EXAMPLE_BRIEF);
    const exampleStages = createInitialStageStatuses();
    for (const s of PIPELINE_STAGES) {
      exampleStages[s.number] = {
        stageNumber: s.number,
        stageName: s.name,
        status: s.number === 9 ? evalState.status : 'completed',
        message: s.number === 9 ? evalState.headline : s.description,
      };
    }
    setStageStatuses(exampleStages);
    setHasPipelineRun(true);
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
    setActiveProject(null);
    saveActiveProjectState(null);
    setProjectVersions([]);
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
    const updated = withRecalculatedClarity({
      ...brief,
      ambiguities: brief.ambiguities.map((a) =>
        a.id === id ? { ...a, resolved: !a.resolved } : a
      ),
    });
    setBrief(updated);
    markItemEdited('ambiguity', id);
    showToast(`Updated ${id} · Clarity Index ${updated.clarityOverview.clarityScore}/100`);
  };

  const jumpToContradiction = (contradictionId: string) => {
    setActiveTab('contradictions');
    setExpandedContradictions((prev) => ({ ...prev, [contradictionId]: true }));
    setPulsingContradictionId(contradictionId);
    window.setTimeout(() => {
      const el = document.getElementById(`contradiction-${contradictionId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 240);
    window.setTimeout(() => {
      setPulsingContradictionId((curr) => (curr === contradictionId ? null : curr));
    }, 2400);
  };

  const resolveContradiction = (
    contradiction: ContradictionItem,
    option: ContradictionResolutionOption
  ) => {
    if (!brief) return;

    let nextQuestions = brief.clientQuestions;
    if (option.status === 'pending_client') {
      const alreadyQueued = brief.clientQuestions.some(
        (q) =>
          q.relatedTopic.toLowerCase().includes(contradiction.id.toLowerCase()) ||
          q.question.toLowerCase().includes(contradiction.clarificationNeeded.slice(0, 32).toLowerCase()) ||
          (contradiction.id === 'CON-1' && /public.*login|every page.*login/i.test(q.question))
      );
      if (!alreadyQueued) {
        nextQuestions = [
          {
            id: `Q-${Date.now().toString(36).slice(-4).toUpperCase()}`,
            question: contradiction.clarificationNeeded,
            priority: 'critical_blocker',
            rationale: `Clarifies contradiction ${contradiction.id} before implementation.`,
            relatedTopic: `${contradiction.id} Clarification`,
            answered: false,
          },
          ...brief.clientQuestions,
        ];
      }
    }

    const updated = withRecalculatedClarity({
      ...brief,
      contradictions: brief.contradictions.map((c) =>
        c.id === contradiction.id
          ? {
              ...c,
              resolutionStatus: option.status,
              resolutionChoice: option.choice,
              resolutionNote: option.note,
            }
          : c
      ),
      clientQuestions: nextQuestions,
    });

    setBrief(updated);
    markItemEdited('contradiction', contradiction.id);
    const nextStage9 = evaluateStage9State(updated);
    showToast(
      option.status === 'pending_client'
        ? `${contradiction.id} queued for client · Clarity ${updated.clarityOverview.clarityScore}/100 · Stage 9: ${nextStage9.label}`
        : `Resolved ${contradiction.id} · Clarity ${updated.clarityOverview.clarityScore}/100 · Stage 9: ${nextStage9.label}`
    );
  };

  const reopenContradiction = (id: string) => {
    if (!brief) return;
    const updated = withRecalculatedClarity({
      ...brief,
      contradictions: brief.contradictions.map((c) =>
        c.id === id
          ? {
              ...c,
              resolutionStatus: 'open',
              resolutionChoice: undefined,
              resolutionNote: undefined,
            }
          : c
      ),
    });
    setBrief(updated);
    markItemEdited('contradiction', id);
    const nextStage9 = evaluateStage9State(updated);
    showToast(
      `Reopened ${id} · Clarity ${updated.clarityOverview.clarityScore}/100 · Stage 9: ${nextStage9.label}`
    );
  };

  const setMissingResolution = (id: string, status: ResolutionStatus) => {
    if (!brief) return;
    const note =
      status === 'pending_client'
        ? 'Marked as pending client clarification.'
        : status === 'resolved'
        ? 'Decision confirmed during brief review.'
        : undefined;
    const updated = withRecalculatedClarity({
      ...brief,
      missingDecisions: brief.missingDecisions.map((m) =>
        m.id === id
          ? {
              ...m,
              resolutionStatus: status,
              resolutionNote: note,
            }
          : m
      ),
    });
    setBrief(updated);
    markItemEdited('missing', id);
    const nextStage9 = evaluateStage9State(updated);
    const statusLabel =
      status === 'pending_client'
        ? 'pending client'
        : status === 'resolved'
        ? 'resolved'
        : 'reopened';
    showToast(
      `${id} ${statusLabel} · Clarity ${updated.clarityOverview.clarityScore}/100 · Stage 9: ${nextStage9.label}`
    );
  };

  const handleExportJson = () => {
    if (!brief) return;
    const editedKeys = Object.keys(editedMap).filter((k) => editedMap[k]);
    const liveClarity = recalculateClarityOverview(brief);
    const stage9 = evaluateStage9State(brief);
    const exportPayload = {
      ...brief,
      clarityOverview: liveClarity,
      stage9Status: stage9.status,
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
    setBrief(
      withRecalculatedClarity({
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
      })
    );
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
    setBrief(
      withRecalculatedClarity({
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
      })
    );
    markItemEdited('missing', missingDraft.id);
    cancelActiveEdit();
    showToast(`Saved ${missingDraft.id}`);
  };

  const saveContradiction = () => {
    if (!brief || !contraDraft) return;
    setBrief(
      withRecalculatedClarity({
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
      })
    );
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
    setBrief(
      withRecalculatedClarity({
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
      })
    );
    markItemEdited('question', nextId);
    setNewQuestionText('');
    setNewQuestionTopic('');
    showToast(`Added question ${nextId}`);
  };

  const removeQuestion = (id: string) => {
    if (!brief) return;
    setBrief(
      withRecalculatedClarity({
        ...brief,
        clientQuestions: brief.clientQuestions.filter((q) => q.id !== id),
      })
    );
    clearItemEdited('question', id);
    if (activeEditKey === `question:${id}`) cancelActiveEdit();
    showToast(`Removed question ${id}`);
  };

  const toggleQuestionAnswered = (id: string) => {
    if (!brief) return;
    setBrief(
      withRecalculatedClarity({
        ...brief,
        clientQuestions: brief.clientQuestions.map((q) =>
          q.id === id ? { ...q, answered: !q.answered } : q
        ),
      })
    );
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
          `- **${m.id} ${m.missingDecision}** [${m.priority}${m.resolutionStatus && m.resolutionStatus !== 'open' ? ` · ${m.resolutionStatus.replace('_', ' ')}` : ''}]${editedTag('missing', m.id)}: ${m.whyItMatters} (Impact: ${m.impactIfUnresolved})`
      ),
      '',
      `## 5. Contradictions`,
      ...b.contradictions.map(
        (c) =>
          `- **${c.id}** [${c.severity}${c.resolutionStatus && c.resolutionStatus !== 'open' ? ` · ${c.resolutionStatus.replace('_', ' ')}` : ''}]${editedTag('contradiction', c.id)}: ${c.conflictingStatements.join(' vs. ')} — ${c.whyConflict}${c.resolutionChoice ? ` (Working decision: ${c.resolutionChoice})` : ''} (Clarification: ${c.clarificationNeeded})`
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

  const handleModeChange = (nextMode: WorkspaceMode) => {
    setWorkspaceMode(nextMode);
    try {
      localStorage.setItem('briefready_workspace_mode', nextMode);
    } catch {
      // Ignore storage errors
    }
    if (nextMode === 'client' && !CLIENT_MODE_TABS.includes(activeTab)) {
      setActiveTab('overview');
    }
    if (nextMode === 'judge' && brief && !hasPipelineRun) {
      const evalState = evaluateStage9State(brief);
      const judgeStages = createInitialStageStatuses();
      for (const s of PIPELINE_STAGES) {
        judgeStages[s.number] = {
          stageNumber: s.number,
          stageName: s.name,
          status: s.number === 9 ? evalState.status : 'completed',
          message: s.number === 9 ? evalState.headline : s.description,
        };
      }
      setStageStatuses(judgeStages);
      setHasPipelineRun(true);
    }
    const modeToast =
      nextMode === 'judge'
        ? 'Judge Mode: Evidence Gate audit & Clarity formula live'
        : nextMode === 'client'
        ? 'Client Mode: Clean plain-language sign-off view'
        : 'Freelancer Mode: Full editing & intelligence tools';
    showToast(modeToast);
  };

  const formatClientSummaryEmail = (b: ProjectBrief) => {
    const confirmed = b.requirements.filter((r) => r.evidenceStatus === 'confirmed');
    const pendingQuestions = b.clientQuestions.filter((q) => !q.answered);
    const openConflicts = b.contradictions.filter(isContradictionOpen);
    const lines = [
      `Subject: Quick Scope Confirmation — ${b.overview.title}`,
      '',
      'Hi,',
      '',
      'Thanks for sending over your project details! Before we begin development, here is a quick summary of what we confirmed and the few decisions we need your input on:',
      '',
      'Confirmed Scope:',
      ...confirmed.map((r) => `- ${r.description}`),
      '',
      ...(openConflicts.length > 0
        ? [
            'Items Needing Clarification (Conflicting Notes):',
            ...openConflicts.map(
              (c) => `- ${c.conflictingStatements[0]} vs. ${c.conflictingStatements[1]} -> ${c.clarificationNeeded}`
            ),
            '',
          ]
        : []),
      'Questions for You:',
      ...pendingQuestions.map((q, i) => `${i + 1}. ${q.question}`),
      '',
      'Proposed Deliverables (please confirm):',
      ...b.deliverables.map((d) => `- ${d.title} (${d.classification})`),
      '',
      'Once you reply to these points, we will lock the final brief and timeline!',
    ];
    return lines.join('\n');
  };

  const liveClarity = brief ? recalculateClarityOverview(brief) : null;
  const stage9Eval = brief ? evaluateStage9State(brief) : null;
  const visibleTabs =
    workspaceMode === 'client'
      ? TABS.filter((t) => CLIENT_MODE_TABS.includes(t.id))
      : TABS;
  const openAmbiguityCount = brief ? brief.ambiguities.filter((a) => !a.resolved).length : 0;
  const openMissingCount = brief
    ? brief.missingDecisions.filter((m) => m.isApplicableToProject && isMissingOpen(m)).length
    : 0;
  const openContradictionCount = brief
    ? brief.contradictions.filter(isContradictionOpen).length
    : 0;
  const totalMeasuredLatencyMs = Object.values(stageStatuses).reduce(
    (sum, s) => sum + (typeof s.durationMs === 'number' ? s.durationMs : 0),
    0
  );

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F8FAFC] text-[#172554] flex flex-col selection:bg-[#3978E8]/15">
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

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <WorkspaceModeSwitcher mode={workspaceMode} onChange={handleModeChange} />
            <ThemeToggle theme={theme} onToggle={onToggleTheme} compact />
            {/* Saved Projects & Versions Popover */}
            {(dbConfigured || savedProjects.length > 0) && (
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
                  title="Saved projects in Firestore (via backend)"
                >
                  {cloudStatus === 'error' ? (
                    <CloudOff className="h-3.5 w-3.5" />
                  ) : (
                    <Cloud className="h-3.5 w-3.5 text-[#3978E8]" />
                  )}
                  <span className="hidden md:inline">
                    {activeProject
                      ? cloudStatus === 'saving'
                        ? `Saving v${activeProject.version}...`
                        : cloudStatus === 'error'
                        ? `Local · v${activeProject.version}`
                        : `Saved · v${activeProject.version}`
                      : 'Projects'}
                  </span>
                  {savedProjects.length > 0 && (
                    <span className="rounded-full bg-[#3978E8]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#3978E8]">
                      {savedProjects.length}
                    </span>
                  )}
                </button>

                {historyOpen && (
                  <div className="absolute right-0 mt-2 w-72 sm:w-80 rounded-2xl border border-[#E2E8F0] bg-white p-3 shadow-2xl z-40 space-y-2.5">
                    <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#172554]">
                        <History className="h-3.5 w-3.5 text-[#3978E8]" />
                        Saved Projects
                      </span>
                      {activeProject && projectVersions.length > 1 && (
                        <span className="text-[10px] font-medium text-[#64748B]">
                          {projectVersions.length} versions
                        </span>
                      )}
                    </div>

                    {activeProject && projectVersions.length > 1 && (
                      <div className="flex flex-wrap gap-1 pb-2 border-b border-[#E2E8F0]">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] w-full">
                          Active Project Versions
                        </span>
                        {projectVersions.map((v) => {
                          const ref = savedProjects.find(
                            (p) => p.projectId === activeProject.projectId
                          );
                          return (
                            <button
                              key={v.version}
                              type="button"
                              onClick={() =>
                                ref && void handleOpenSavedProject(ref, v.version)
                              }
                              className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                                activeProject.version === v.version
                                  ? 'border-[#3978E8] bg-[#3978E8] text-white'
                                  : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#172554] hover:border-[#3978E8]/40'
                              }`}
                            >
                              v{v.version}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {savedProjects.length === 0 ? (
                      <p className="text-xs text-[#64748B] py-2">
                        No saved projects yet. Analyze a request and click{' '}
                        <strong>Save project</strong> to store it in Firestore.
                      </p>
                    ) : (
                      <ul className="max-h-56 overflow-y-auto space-y-1.5">
                        {savedProjects.map((entry) => (
                          <li
                            key={entry.projectId}
                            className="flex items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2"
                          >
                            <button
                              type="button"
                              onClick={() => void handleOpenSavedProject(entry)}
                              className="text-left min-w-0 flex-1"
                            >
                              <div className="text-xs font-semibold text-[#172554] truncate hover:text-[#3978E8]">
                                {entry.title}
                              </div>
                              <div className="text-[10px] text-[#64748B]">
                                v{entry.latestVersion} ·{' '}
                                {new Date(entry.updatedAt).toLocaleString()}
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleForgetLocalProject(entry.projectId)}
                              className="text-[#94A3B8] hover:text-[#DC5555] shrink-0 p-1"
                              title="Remove from browser list"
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
              className={`hidden lg:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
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
                {!activeProject ? (
                  <button
                    type="button"
                    onClick={() => void handleSaveProject()}
                    disabled={cloudStatus === 'saving'}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 sm:px-3 py-1.5 text-xs font-semibold disabled:opacity-50 transition-colors ${
                      dbConfigured
                        ? 'border-[#3978E8]/35 bg-[#3978E8]/10 text-[#3978E8] hover:bg-[#3978E8]/20'
                        : 'border-[#D99A32]/40 bg-[#D99A32]/10 text-[#B45309] hover:bg-[#D99A32]/20'
                    }`}
                    title={
                      dbConfigured
                        ? 'Save project to Firestore (creates v1 + private edit token)'
                        : 'Cloud Firestore is not configured on Render yet — click to save locally in your browser'
                    }
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>
                      {cloudStatus === 'saving'
                        ? 'Saving...'
                        : dbConfigured
                        ? 'Save project'
                        : 'Save locally'}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleCreateShareLink()}
                    disabled={shareLoading}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#69B9AD]/50 bg-[#69B9AD]/15 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-[#172554] hover:bg-[#69B9AD]/25 disabled:opacity-50 transition-colors"
                    title="Create a read-only public link for your client"
                  >
                    <Share2 className="h-3.5 w-3.5 text-[#3978E8]" />
                    <span>{shareLoading ? 'Sharing...' : 'Share'}</span>
                  </button>
                )}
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
        <section className="lg:col-span-7 min-w-0 p-4 sm:p-6 flex flex-col gap-5 bg-[#F8FAFC] overflow-y-auto overflow-x-hidden">
          {workspaceMode !== 'client' && (isAnalyzing || hasPipelineRun) && (
            <div className="min-w-0 rounded-2xl border border-[#3978E8]/30 bg-white p-4 sm:p-5 space-y-3 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold text-[#172554]">
                <span>9-Stage Intelligence Pipeline Execution</span>
                <span className="font-mono text-xs text-[#3978E8]">
                  {Object.values(stageStatuses).filter((s) =>
                    s.status === 'completed' ||
                    s.status === 'needs_review' ||
                    s.status === 'resolved' ||
                    s.status === 'ready_for_client'
                  ).length} / 9 Completed
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
                {PIPELINE_STAGES.map((stage) => {
                  const rawSt = stageStatuses[stage.number]?.status ?? 'pending';
                  const st =
                    stage.number === 9 && brief && !isAnalyzing && stage9Eval && rawSt !== 'failed' && rawSt !== 'running'
                      ? stage9Eval.status
                      : rawSt;
                  const durationMs = stageStatuses[stage.number]?.durationMs;
                  const badgeStyle =
                    st === 'completed' || st === 'resolved'
                      ? 'border-[#16A34A]/35 bg-[#16A34A]/10 text-[#16A34A]'
                      : st === 'ready_for_client'
                      ? 'border-[#3978E8]/40 bg-[#3978E8]/10 text-[#3978E8]'
                      : st === 'needs_review'
                      ? 'border-[#D99A32]/50 bg-[#D99A32]/12 text-[#B45309]'
                      : st === 'failed'
                      ? 'border-[#DC5555]/35 bg-[#DC5555]/10 text-[#DC5555]'
                      : st === 'running'
                      ? 'border-[#3978E8]/40 bg-[#3978E8]/10 text-[#3978E8]'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]';
                  const statusLabel =
                    st === 'ready_for_client'
                      ? 'READY FOR CLIENT'
                      : st.replace(/_/g, ' ').toUpperCase();
                  return (
                    <div
                      key={stage.number}
                      title={
                        stage.number === 9 && stage9Eval
                          ? stage9Eval.headline
                          : stageStatuses[stage.number]?.message
                      }
                      className={`min-w-0 rounded-xl border p-2.5 space-y-1 transition-colors ${badgeStyle}`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-semibold">
                        <span className="min-w-0 truncate">{stage.name}</span>
                        <span className="shrink-0 whitespace-nowrap rounded-full bg-white/75 px-1.5 py-0.5 text-[9px] font-bold tracking-wide">
                          {statusLabel}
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
              {brief && !isAnalyzing && stage9Eval && stage9Eval.status === 'needs_review' && (
                <div className="rounded-xl border-2 border-[#D99A32]/60 border-l-4 border-l-[#DC5555] bg-[#FFFBEB] p-3.5 sm:p-4 space-y-2.5 text-xs text-[#172554] shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <p className="font-bold flex items-start gap-1.5 text-[#B45309]">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-[#DC5555] mt-0.5" />
                        <span>{stage9Eval.headline}</span>
                      </p>
                      <p className="text-[11px] text-[#64748B]">
                        Resolving or marking flagged items as pending client clarification recalculates your Clarity Index without altering the verbatim original request.
                      </p>
                    </div>
                    {stage9Eval.openContradictions.length > 0 && (
                      <button
                        type="button"
                        onClick={() => jumpToContradiction(stage9Eval.openContradictions[0].id)}
                        className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#DC5555] px-3 py-2 text-xs font-semibold text-white hover:bg-[#c54444] transition-colors shadow-sm"
                      >
                        <AlertTriangle className="h-3.5 w-3.5" />
                        <span>
                          Jump to Contradiction ({stage9Eval.openContradictions[0].id})
                        </span>
                      </button>
                    )}
                  </div>
                  {(stage9Eval.unresolvedIssues.length > 0 || stage9Eval.openContradictions.length > 0) && (
                    <ul className="list-disc list-inside space-y-1 text-[#64748B] pt-1 border-t border-[#D99A32]/25">
                      {stage9Eval.unresolvedIssues.map((iss, idx) => (
                        <li key={`gate-${iss.itemId ?? 'issue'}-${idx}`}>
                          <strong className="text-[#172554]">
                            {iss.itemId ? `${iss.itemId} (${iss.stage})` : iss.stage}:
                          </strong>{' '}
                          {iss.message}
                        </li>
                      ))}
                      {stage9Eval.openContradictions
                        .filter(
                          (c) => !stage9Eval.unresolvedIssues.some((iss) => iss.itemId === c.id)
                        )
                        .map((c) => (
                          <li key={`gate-con-${c.id}`}>
                            <strong className="text-[#172554]">{c.id} (Contradiction):</strong>{' '}
                            {c.conflictingStatements[0]} vs. {c.conflictingStatements[1]}
                          </li>
                        ))}
                    </ul>
                  )}
                </div>
              )}
              {brief && !isAnalyzing && stage9Eval && stage9Eval.status === 'ready_for_client' && (
                <div className="rounded-xl border border-[#3978E8]/40 border-l-4 border-l-[#3978E8] bg-[#EFF6FF] p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 text-xs text-[#172554]">
                  <div className="min-w-0 flex items-start gap-2">
                    <Clock className="h-4 w-4 text-[#3978E8] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-[#1D4ED8]">Stage 9: Ready for Client</p>
                      <p className="text-[#64748B] mt-0.5">{stage9Eval.headline}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('questions')}
                    className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#3978E8]/35 bg-white px-3 py-1.5 text-xs font-semibold text-[#3978E8] hover:bg-[#3978E8]/5 transition-colors"
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                    Open Questions
                  </button>
                </div>
              )}
              {brief && !isAnalyzing && stage9Eval && stage9Eval.status === 'resolved' && (
                <div className="rounded-xl border border-[#16A34A]/35 border-l-4 border-l-[#16A34A] bg-[#F0FDF4] p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 text-xs text-[#172554]">
                  <div className="min-w-0 flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-[#15803D]">Stage 9: Resolved</p>
                      <p className="text-[#64748B] mt-0.5">{stage9Eval.headline}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('contradictions')}
                    className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#16A34A]/35 bg-white px-3 py-1.5 text-xs font-semibold text-[#15803D] hover:bg-[#16A34A]/5 transition-colors"
                  >
                    View Decisions
                  </button>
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
              {/* Active Mode Context Banner (Client Sign-Off or Judge Evidence Audit) */}
              {workspaceMode === 'client' && (
                <div className="rounded-2xl border border-[#16A34A]/35 border-l-4 border-l-[#16A34A] bg-[#F0FDF4] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-[#172554]">
                  <div className="min-w-0 flex items-start gap-2.5">
                    <UserCheck className="h-4 w-4 text-[#16A34A] shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <p className="font-bold text-[#15803D]">
                        Client Sign-Off Mode
                      </p>
                      <p className="text-[#64748B]">
                        Plain-language view highlighting confirmed scope, deliverable approvals, and open questions—no internal pipeline noise.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopy(
                        formatClientSummaryEmail(brief),
                        'client-email',
                        'Client sign-off email copied'
                      )
                    }
                    className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#16A34A] px-3 py-2 text-xs font-semibold text-white hover:bg-[#15803d] transition-colors shadow-sm"
                  >
                    {copiedKey === 'client-email' ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedKey === 'client-email' ? 'Email Copied' : 'Copy Client Email'}
                  </button>
                </div>
              )}

              {workspaceMode === 'judge' && liveClarity && stage9Eval && (
                <div className="rounded-2xl border border-[#3978E8]/40 bg-white p-4 space-y-3 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#172554]">
                      <Award className="h-4 w-4 text-[#3978E8]" />
                      Judge Evidence Audit · Live Metrics
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        stage9Eval.status === 'needs_review'
                          ? 'border-[#D99A32]/50 bg-[#FFFBEB] text-[#B45309]'
                          : stage9Eval.status === 'ready_for_client'
                          ? 'border-[#3978E8]/40 bg-[#EFF6FF] text-[#1D4ED8]'
                          : 'border-[#16A34A]/40 bg-[#F0FDF4] text-[#15803D]'
                      }`}
                    >
                      <ShieldCheck className="h-3 w-3" />
                      Stage 9: {stage9Eval.label}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-1">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                        Quote Traceability
                      </div>
                      <div className="text-base font-bold text-[#16A34A]">
                        {brief.requirements.filter((r) => r.quoteVerified).length} /{' '}
                        {brief.requirements.length} Verified
                      </div>
                      <p className="text-[11px] text-[#64748B]">
                        Exact substring match vs. verbatim request.
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-1">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                        Core Principle Guard
                      </div>
                      <div className="text-base font-bold text-[#172554]">
                        {liveClarity.totalInferredOrUnverified} Unverified Kept Separate
                      </div>
                      <p className="text-[11px] text-[#64748B]">
                        Assumptions are never promoted to confirmed.
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-1">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                        {totalMeasuredLatencyMs > 0 ? 'Measured Pipeline Time' : 'Evidence Gate Status'}
                      </div>
                      <div className="text-base font-bold text-[#3978E8]">
                        {totalMeasuredLatencyMs > 0
                          ? `${(totalMeasuredLatencyMs / 1000).toFixed(1)}s total`
                          : `${stage9Eval.openContradictions.length} open conflict(s)`}
                      </div>
                      <p className="text-[11px] text-[#64748B]">
                        {totalMeasuredLatencyMs > 0
                          ? 'Real backend execution time summed.'
                          : 'Zero fake timings shown for example brief.'}
                      </p>
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3978E8]/25 bg-[#EFF6FF] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#172554]">
                    <span>
                      Clarity Formula: round(100 × {liveClarity.totalConfirmedRequirements} ÷ (
                      {liveClarity.totalConfirmedRequirements} + 3×{openContradictionCount} +{' '}
                      {openAmbiguityCount} + {openMissingCount} +{' '}
                      {liveClarity.totalInferredOrUnverified})) ={' '}
                      <strong className="text-[#3978E8]">{liveClarity.clarityScore}/100</strong>
                    </span>
                    {stage9Eval.openContradictions.length > 0 && (
                      <button
                        type="button"
                        onClick={() => jumpToContradiction(stage9Eval.openContradictions[0].id)}
                        className="font-sans font-semibold text-[#DC5555] hover:underline"
                      >
                        Resolve {stage9Eval.openContradictions[0].id} →
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Scope Clarity Overview Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 sm:gap-3">
                <StatCard
                  label="Confirmed Reqs"
                  value={liveClarity?.totalConfirmedRequirements ?? 0}
                  accent="text-[#16A34A]"
                />
                <StatCard
                  label="Ambiguities"
                  value={brief.ambiguities.filter((a) => !a.resolved).length}
                  accent="text-[#D99A32]"
                />
                <StatCard
                  label="Missing Info"
                  value={brief.missingDecisions.filter(isMissingOpen).length}
                  accent="text-[#3978E8]"
                />
                <StatCard
                  label="Contradictions"
                  value={brief.contradictions.filter(isContradictionOpen).length}
                  accent={
                    brief.contradictions.filter(isContradictionOpen).length > 0
                      ? 'text-[#DC5555]'
                      : 'text-[#16A34A]'
                  }
                />
                <div
                  className="col-span-2 sm:col-span-1 min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-3 shadow-sm"
                  title={liveClarity?.scoreMethodology ?? brief.clarityOverview.scoreMethodology}
                >
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Clarity Index
                  </div>
                  <div className="mt-1 flex items-baseline gap-1.5 text-xl font-bold text-[#3978E8]">
                    <span>{liveClarity?.clarityScore ?? brief.clarityOverview.clarityScore}/100</span>
                    {stage9Eval && stage9Eval.status === 'resolved' && (
                      <span className="text-[10px] font-semibold uppercase text-[#16A34A]">
                        Resolved
                      </span>
                    )}
                    {stage9Eval && stage9Eval.status === 'ready_for_client' && (
                      <span className="text-[10px] font-semibold uppercase text-[#3978E8]">
                        Queued
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Dashboard Tabs with Sliding Pill (single-row scroll on narrow screens) */}
              <div className="relative z-0 flex flex-nowrap overflow-x-auto sm:flex-wrap gap-1.5 border-b border-[#E2E8F0] pb-3 -mx-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {visibleTabs.map((tab) => {
                  const isActive = activeTab === tab.id;
                  const openContraCount =
                    tab.id === 'contradictions'
                      ? brief.contradictions.filter(isContradictionOpen).length
                      : 0;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`relative shrink-0 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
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
                      <span className="relative z-10 inline-flex items-center gap-1.5">
                        {tab.label}
                        {openContraCount > 0 && (
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                              isActive
                                ? 'bg-white/25 text-white'
                                : 'bg-[#DC5555]/15 text-[#DC5555]'
                            }`}
                          >
                            {openContraCount}
                          </span>
                        )}
                      </span>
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
                          Clarity Index Methodology: {liveClarity?.scoreMethodology ?? brief.clarityOverview.scoreMethodology}
                        </p>
                      </div>

                      {/* Evidence Validation Gate Report */}
                      {stage9Eval && (
                        <div
                          className={`rounded-2xl p-4 sm:p-5 space-y-3 shadow-sm ${
                            stage9Eval.status === 'needs_review'
                              ? 'border-2 border-[#D99A32]/60 border-l-4 border-l-[#DC5555] bg-[#FFFBEB]'
                              : stage9Eval.status === 'ready_for_client'
                              ? 'border border-[#3978E8]/40 border-l-4 border-l-[#3978E8] bg-[#EFF6FF]'
                              : 'border border-[#16A34A]/35 border-l-4 border-l-[#16A34A] bg-[#F0FDF4]'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#172554]">
                              {stage9Eval.status === 'needs_review' ? (
                                <AlertTriangle className="h-4 w-4 text-[#DC5555]" />
                              ) : stage9Eval.status === 'ready_for_client' ? (
                                <Clock className="h-4 w-4 text-[#3978E8]" />
                              ) : (
                                <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                              )}
                              Evidence Validation Gate
                            </span>
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
                                stage9Eval.status === 'needs_review'
                                  ? 'border-[#D99A32]/50 bg-white text-[#B45309]'
                                  : stage9Eval.status === 'ready_for_client'
                                  ? 'border-[#3978E8]/40 bg-white text-[#1D4ED8]'
                                  : 'border-[#16A34A]/40 bg-white text-[#15803D]'
                              }`}
                            >
                              {stage9Eval.label}
                            </span>
                          </div>
                          <p className="text-xs font-medium text-[#172554]">
                            {stage9Eval.headline}
                          </p>
                          <p className="text-xs text-[#64748B]">
                            {brief.requirements.filter((r) => r.quoteVerified).length} of{' '}
                            {brief.requirements.length} extracted requirement(s) verified verbatim
                            against the original client request.
                          </p>
                          {stage9Eval.openContradictions.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              {stage9Eval.openContradictions.map((c) => (
                                <button
                                  key={`ov-jump-${c.id}`}
                                  type="button"
                                  onClick={() => jumpToContradiction(c.id)}
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#DC5555] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#c54444] transition-colors shadow-sm"
                                >
                                  <AlertTriangle className="h-3.5 w-3.5" />
                                  <span>Jump to Contradiction ({c.id})</span>
                                  <ArrowRight className="h-3.5 w-3.5" />
                                </button>
                              ))}
                            </div>
                          )}
                          {stage9Eval.unresolvedIssues.length > 0 && (
                            <ul className="list-disc list-inside space-y-1 text-xs text-[#64748B] pt-2 border-t border-[#D99A32]/25">
                              {stage9Eval.unresolvedIssues.map((iss, idx) => (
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
                      )}

                      {/* Scope Risk Radar (hidden in Client Sign-Off mode) */}
                      {workspaceMode !== 'client' ? (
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
                      ) : (
                        <div className="rounded-2xl border border-[#69B9AD]/40 bg-white p-5 space-y-3 shadow-sm">
                          <div className="flex items-center gap-2 text-sm font-semibold text-[#172554]">
                            <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                            Ready for Client Sign-Off
                          </div>
                          <p className="text-xs text-[#64748B] leading-relaxed">
                            Review the confirmed requirements, answer the{' '}
                            <strong className="text-[#172554]">
                              {brief.clientQuestions.filter((q) => !q.answered).length} open question(s)
                            </strong>
                            , and approve proposed items in the{' '}
                            <strong className="text-[#172554]">Deliverables</strong> tab before development starts.
                          </p>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => setActiveTab('questions')}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#3978E8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2d68d4] transition-colors"
                            >
                              <HelpCircle className="h-3.5 w-3.5" />
                              Review Client Questions
                            </button>
                            <button
                              type="button"
                              onClick={() => setActiveTab('deliverables')}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#172554] hover:border-[#3978E8]/40 transition-colors"
                            >
                              <ListChecks className="h-3.5 w-3.5 text-[#16A34A]" />
                              Review Deliverables
                            </button>
                          </div>
                        </div>
                      )}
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
                        const mStatus: ResolutionStatus = m.resolutionStatus ?? 'open';
                        return (
                          <div
                            key={m.id}
                            className={`rounded-xl border p-4 space-y-2.5 shadow-sm transition-colors ${
                              mStatus === 'resolved'
                                ? 'border-[#16A34A]/35 bg-[#F0FDF4]/60'
                                : mStatus === 'pending_client'
                                ? 'border-[#3978E8]/35 bg-[#EFF6FF]/60'
                                : 'border-[#E2E8F0] bg-white'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2 min-w-0">
                                <FileSearch className="h-4 w-4 shrink-0 text-[#3978E8]" />
                                {!isEditing && (
                                  <span className="text-sm font-semibold text-[#172554]">
                                    {m.missingDecision}
                                  </span>
                                )}
                                <span className="rounded-full bg-[#3978E8]/10 border border-[#3978E8]/20 px-2 py-0.5 text-[11px] font-semibold uppercase text-[#3978E8]">
                                  {isEditing && missingDraft ? missingDraft.priority : m.priority}
                                </span>
                                {mStatus === 'resolved' && (
                                  <span className="rounded-full bg-[#16A34A]/15 border border-[#16A34A]/30 px-2 py-0.5 text-[10px] font-bold uppercase text-[#15803D]">
                                    Resolved
                                  </span>
                                )}
                                {mStatus === 'pending_client' && (
                                  <span className="rounded-full bg-[#3978E8]/15 border border-[#3978E8]/30 px-2 py-0.5 text-[10px] font-bold uppercase text-[#1D4ED8]">
                                    Pending Client
                                  </span>
                                )}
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
                                {m.resolutionNote && (
                                  <p className="text-xs font-medium text-[#15803D]">
                                    {m.resolutionNote}
                                  </p>
                                )}
                                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2E8F0]/70">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setMissingResolution(
                                        m.id,
                                        mStatus === 'resolved' ? 'open' : 'resolved'
                                      )
                                    }
                                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                                      mStatus === 'resolved'
                                        ? 'border-[#16A34A] bg-[#16A34A] text-white'
                                        : 'border-[#16A34A]/35 bg-[#16A34A]/10 text-[#15803D] hover:bg-[#16A34A]/20'
                                    }`}
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    {mStatus === 'resolved' ? 'Resolved' : 'Mark Resolved'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setMissingResolution(
                                        m.id,
                                        mStatus === 'pending_client' ? 'open' : 'pending_client'
                                      )
                                    }
                                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                                      mStatus === 'pending_client'
                                        ? 'border-[#3978E8] bg-[#3978E8] text-white'
                                        : 'border-[#3978E8]/35 bg-[#3978E8]/10 text-[#1D4ED8] hover:bg-[#3978E8]/20'
                                    }`}
                                  >
                                    <Clock className="h-3.5 w-3.5" />
                                    {mStatus === 'pending_client' ? 'Pending Client' : 'Ask Client'}
                                  </button>
                                  {mStatus !== 'open' && (
                                    <button
                                      type="button"
                                      onClick={() => setMissingResolution(m.id, 'open')}
                                      className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-medium text-[#64748B] hover:text-[#172554]"
                                    >
                                      <RotateCcw className="h-3 w-3" />
                                      Reopen
                                    </button>
                                  )}
                                </div>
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
                          const cStatus: ResolutionStatus = c.resolutionStatus ?? 'open';
                          const isExpanded =
                            expandedContradictions[c.id] ?? true;
                          const isPulsing = pulsingContradictionId === c.id;
                          const options = getContradictionResolutionOptions(c);
                          return (
                            <div
                              key={c.id}
                              id={`contradiction-${c.id}`}
                              className={`min-w-0 rounded-2xl border p-4 space-y-3 shadow-sm transition-all scroll-mt-24 ${
                                isPulsing
                                  ? 'ring-2 ring-[#DC5555] ring-offset-2 ring-offset-[#F8FAFC]'
                                  : ''
                              } ${
                                cStatus === 'resolved'
                                  ? 'border-[#16A34A]/40 bg-[#F0FDF4]/60'
                                  : cStatus === 'pending_client'
                                  ? 'border-[#3978E8]/40 bg-[#EFF6FF]/60'
                                  : 'border-[#DC5555]/45 bg-white'
                              }`}
                            >
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedContradictions((prev) => ({
                                      ...prev,
                                      [c.id]: !(prev[c.id] ?? true),
                                    }))
                                  }
                                  className="min-w-0 flex-1 flex flex-wrap items-center gap-2 text-left"
                                  aria-expanded={isExpanded}
                                >
                                  {cStatus === 'resolved' ? (
                                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A]" />
                                  ) : cStatus === 'pending_client' ? (
                                    <Clock className="h-4 w-4 shrink-0 text-[#3978E8]" />
                                  ) : (
                                    <AlertTriangle className="h-4 w-4 shrink-0 text-[#DC5555]" />
                                  )}
                                  <span className="font-mono text-[11px] font-bold text-[#64748B]">
                                    {c.id}
                                  </span>
                                  {!isEditing && (
                                    <span
                                      className={`text-sm font-semibold ${
                                        cStatus === 'resolved'
                                          ? 'text-[#15803D]'
                                          : cStatus === 'pending_client'
                                          ? 'text-[#1D4ED8]'
                                          : 'text-[#DC5555]'
                                      }`}
                                    >
                                      {c.conflictingStatements[0]} vs. {c.conflictingStatements[1]}
                                    </span>
                                  )}
                                  <span
                                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                                      cStatus === 'resolved'
                                        ? 'border-[#16A34A]/35 bg-[#16A34A]/15 text-[#15803D]'
                                        : cStatus === 'pending_client'
                                        ? 'border-[#3978E8]/35 bg-[#3978E8]/15 text-[#1D4ED8]'
                                        : 'border-[#DC5555]/25 bg-[#DC5555]/10 text-[#DC5555]'
                                    }`}
                                  >
                                    {cStatus === 'resolved'
                                      ? 'Resolved'
                                      : cStatus === 'pending_client'
                                      ? 'Pending Client'
                                      : isEditing && contraDraft
                                      ? contraDraft.severity.replace('_', ' ')
                                      : c.severity.replace('_', ' ')}
                                  </span>
                                  {isEdited && <EditedBadge />}
                                  <span className="text-[#64748B]">
                                    {isExpanded ? (
                                      <ChevronUp className="h-4 w-4" />
                                    ) : (
                                      <ChevronDown className="h-4 w-4" />
                                    )}
                                  </span>
                                </button>
                                <ItemEditActions
                                  isEditing={isEditing}
                                  isEdited={isEdited}
                                  canRevert={canRevertItem('contradiction', c.id)}
                                  label={c.id}
                                  onEdit={() => {
                                    setExpandedContradictions((prev) => ({
                                      ...prev,
                                      [c.id]: true,
                                    }));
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

                              {isExpanded && (
                                <div className="space-y-3">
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

                                  {/* Quick One-Click Resolution Actions */}
                                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#172554]">
                                        Quick Resolution Actions
                                      </span>
                                      {cStatus !== 'open' && (
                                        <button
                                          type="button"
                                          onClick={() => reopenContradiction(c.id)}
                                          className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#64748B] hover:text-[#172554] transition-colors"
                                        >
                                          <RotateCcw className="h-3 w-3" />
                                          Reopen Conflict
                                        </button>
                                      )}
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                      {options.map((opt) => {
                                        const isSelected =
                                          cStatus === opt.status &&
                                          c.resolutionChoice === opt.choice;
                                        const btnClasses =
                                          opt.variant === 'primary'
                                            ? isSelected
                                              ? 'border-[#16A34A] bg-[#16A34A] text-white shadow-sm'
                                              : 'border-[#16A34A]/40 bg-white text-[#15803D] hover:bg-[#16A34A]/10'
                                            : opt.variant === 'secondary'
                                            ? isSelected
                                              ? 'border-[#172554] bg-[#172554] text-white shadow-sm'
                                              : 'border-[#E2E8F0] bg-white text-[#172554] hover:border-[#172554]/40 hover:bg-white'
                                            : isSelected
                                            ? 'border-[#3978E8] bg-[#3978E8] text-white shadow-sm'
                                            : 'border-[#3978E8]/40 bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#3978E8]/15';
                                        return (
                                          <button
                                            key={opt.id}
                                            type="button"
                                            onClick={() => resolveContradiction(c, opt)}
                                            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors text-left ${btnClasses}`}
                                          >
                                            {opt.variant === 'client' ? (
                                              <HelpCircle className="h-3.5 w-3.5 shrink-0" />
                                            ) : (
                                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                                            )}
                                            <span>{opt.label}</span>
                                          </button>
                                        );
                                      })}
                                    </div>
                                    {c.resolutionChoice && (
                                      <div
                                        className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs ${
                                          cStatus === 'pending_client'
                                            ? 'border-[#3978E8]/30 bg-white text-[#1D4ED8]'
                                            : 'border-[#16A34A]/30 bg-white text-[#15803D]'
                                        }`}
                                      >
                                        <span className="min-w-0">
                                          <strong>
                                            {cStatus === 'pending_client'
                                              ? 'Queued:'
                                              : 'Working decision:'}
                                          </strong>{' '}
                                          {c.resolutionChoice}
                                          {c.resolutionNote ? ` — ${c.resolutionNote}` : ''}
                                        </span>
                                        {cStatus === 'pending_client' && (
                                          <button
                                            type="button"
                                            onClick={() => setActiveTab('questions')}
                                            className="shrink-0 font-semibold text-[#3978E8] hover:underline"
                                          >
                                            View in Questions →
                                          </button>
                                        )}
                                      </div>
                                    )}
                                  </div>

                                  <div className="space-y-1.5">
                                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                                      Verbatim Source Quotes (Read-Only Evidence)
                                    </span>
                                    <div className="flex flex-wrap gap-2">
                                      {c.sourceQuotes.map((q) => (
                                        <button
                                          key={q}
                                          type="button"
                                          onClick={() => handleLocateQuote(q)}
                                          className="inline-flex max-w-full items-start gap-1.5 rounded-lg border border-[#DC5555]/25 bg-[#DC5555]/5 px-2.5 py-1.5 text-left text-xs text-[#DC5555] hover:border-[#DC5555] break-words"
                                          title="Click to highlight this verbatim quote in the read-only Original Client Request"
                                        >
                                          <Quote className="h-3 w-3 shrink-0 mt-0.5" />
                                          <span>&ldquo;{q}&rdquo;</span>
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                </div>
                              )}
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
                      {activeProject && projectVersions.length >= 2 && (
                        <div className="rounded-xl border border-[#69B9AD]/45 bg-[#69B9AD]/10 p-4 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-semibold uppercase tracking-wider text-[#172554]">
                              Compare Saved Firestore Versions
                            </span>
                            <span className="font-mono text-[11px] text-[#64748B]">
                              {projectVersions.length} versions stored
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <select
                              value={compareFromVer}
                              onChange={(e) => setCompareFromVer(Number(e.target.value))}
                              className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#172554]"
                            >
                              {projectVersions.map((v) => (
                                <option key={`from-${v.version}`} value={v.version}>
                                  v{v.version} — {v.title.slice(0, 28)}
                                </option>
                              ))}
                            </select>
                            <ArrowRight className="h-3.5 w-3.5 text-[#3978E8]" />
                            <select
                              value={compareToVer}
                              onChange={(e) => setCompareToVer(Number(e.target.value))}
                              className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#172554]"
                            >
                              {projectVersions.map((v) => (
                                <option key={`to-${v.version}`} value={v.version}>
                                  v{v.version} — {v.title.slice(0, 28)}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => void handleCompareSavedVersions()}
                              disabled={compareLoading}
                              className="rounded-lg bg-[#3978E8] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2d68d4] disabled:opacity-50"
                            >
                              {compareLoading ? 'Comparing...' : 'Compare Saved'}
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3 shadow-sm">
                        <div className="flex items-center gap-2 text-sm font-semibold text-[#172554]">
                          <Scale className="h-4 w-4 text-[#3978E8]" />
                          Scope Change Comparison
                        </div>
                        <p className="text-xs text-[#64748B]">
                          {activeProject
                            ? `Paste the client's reply below to save it as version ${(projectVersions.length || activeProject.version) + 1} in Firestore and compare it against v${activeProject.version}.`
                            : 'Paste an updated client request below to compare it against the original request on the left. (Click "Save project" in the header to store version history.)'}
                        </p>
                        <textarea
                          value={updatedRequestText}
                          onChange={(e) => setUpdatedRequestText(e.target.value)}
                          rows={5}
                          placeholder="Paste the updated client message here..."
                          className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm text-[#172554] placeholder:text-[#94A3B8] focus:border-[#3978E8] focus:bg-white focus:outline-none font-mono"
                        />
                        <div className="flex flex-wrap items-center gap-2.5">
                          {activeProject && (
                            <button
                              type="button"
                              onClick={() => void handleSaveNewVersionAndCompare()}
                              disabled={savingNewVersion || compareLoading}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#3978E8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2d68d4] disabled:opacity-50"
                            >
                              <Save className="h-3.5 w-3.5" />
                              {savingNewVersion
                                ? 'Analyzing & Saving...'
                                : `Save as v${(projectVersions.length || activeProject.version) + 1} & Compare`}
                            </button>
                          )}
                          <button
                            onClick={handleCompareScopes}
                            disabled={compareLoading || savingNewVersion}
                            className={`rounded-lg px-4 py-2 text-xs font-semibold disabled:opacity-50 ${
                              activeProject
                                ? 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#172554] hover:bg-white'
                                : 'bg-[#3978E8] text-white hover:bg-[#2d68d4]'
                            }`}
                          >
                            {compareLoading ? 'Comparing...' : 'Quick Compare'}
                          </button>
                        </div>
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

      {/* Share Read-Only Client Link Modal */}
      <AnimatePresence>
        {shareModalUrl && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#172554]/30 backdrop-blur-sm p-4"
            onClick={() => setShareModalUrl(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-4 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#172554]">Share Read-Only Brief</h3>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Anyone with this link can view version {activeProject?.version ?? 1} read-only
                    — no login required and no edit access.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShareModalUrl(null)}
                  className="rounded-lg border border-[#E2E8F0] p-1 text-[#64748B] hover:text-[#172554]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2">
                <input
                  readOnly
                  value={shareModalUrl}
                  className="flex-1 bg-transparent font-mono text-xs text-[#172554] focus:outline-none truncate"
                />
                <button
                  type="button"
                  onClick={() =>
                    void handleCopy(shareModalUrl, 'share-url', 'Copied share link to clipboard')
                  }
                  className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-[#3978E8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2d68d4]"
                >
                  {copiedKey === 'share-url' ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedKey === 'share-url' ? 'Copied' : 'Copy'}
                </button>
              </div>

              <div className="flex items-center justify-end gap-2">
                <a
                  href={shareModalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#172554] hover:border-[#3978E8]/40"
                >
                  Open Read-Only View
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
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
