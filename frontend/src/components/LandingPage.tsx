import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  FileSearch,
  AlertTriangle,
  GitBranch,
  HelpCircle,
  ShieldCheck,
  Radar,
  Sparkles,
  Quote,
  XCircle,
  Layers,
} from 'lucide-react';

interface LandingPageProps {
  onStartAnalyzing: () => void;
  onViewExample: () => void;
}

const FEATURES = [
  {
    icon: Quote,
    title: 'Evidence-Backed Traceability',
    description:
      'Every confirmed requirement is anchored to an exact quote from the client’s original message. Zero hallucinated commitments.',
    accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  },
  {
    icon: Sparkles,
    title: 'Ambiguity Intelligence',
    description:
      'Flags vague phrases like "modern", "quickly", or "all standard features" and surfaces possible interpretations without guessing.',
    accent: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  },
  {
    icon: FileSearch,
    title: 'Missing Decision Detector',
    description:
      'Checks budget, timeline, authentication, content ownership, and deployment—surfacing only what matters for that specific project.',
    accent: 'text-sky-400 bg-sky-500/10 border-sky-500/20',
  },
  {
    icon: AlertTriangle,
    title: 'Contradiction Validator',
    description:
      'Detects conflicting client statements (e.g., public catalog vs. login on every page) with side-by-side source quotes.',
    accent: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
  },
  {
    icon: Radar,
    title: 'Scope Risk Radar',
    description:
      'Highlights high-risk unresolved decisions before kickoff so freelancers and agencies can prevent scope creep early.',
    accent: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
  },
  {
    icon: HelpCircle,
    title: 'Client-Ready Questions',
    description:
      'Generates non-technical, non-repetitive clarification questions prioritized by critical blockers, scope, and timeline.',
    accent: 'text-violet-400 bg-violet-500/10 border-violet-500/20',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Paste the Raw Client Message',
    description:
      'Drop in an email, Slack thread, or discovery note—no formatting or pre-cleaning required.',
  },
  {
    step: '02',
    title: '9-Stage Evidence Pipeline',
    description:
      'Specialized AI modules extract requirements, detect ambiguities, find contradictions, and verify every quote.',
  },
  {
    step: '03',
    title: 'Review, Edit & Align',
    description:
      'Approve deliverables, send prioritized clarification questions, and export a structured brief.',
  },
];

const BENEFITS = [
  {
    title: 'Eliminate Scope Creep Early',
    description:
      'Catch open-ended expectations like "all standard features" before you quote a fixed price.',
  },
  {
    title: 'Never Assume, Always Verify',
    description:
      'BriefReady separates explicitly confirmed facts from AI-proposed suggestions so nothing slips in as a promise.',
  },
  {
    title: 'Faster Client Sign-Off',
    description:
      'Send clear, jargon-free clarification questions that clients can answer in five minutes.',
  },
];

export default function LandingPage({ onStartAnalyzing, onViewExample }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 selection:bg-indigo-500/30">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <span className="text-lg font-semibold tracking-tight">BriefReady</span>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-sm text-slate-400">
            <a href="#how-it-works" className="hover:text-slate-100 transition-colors">
              How it works
            </a>
            <a href="#features" className="hover:text-slate-100 transition-colors">
              Features
            </a>
            <a href="#example" className="hover:text-slate-100 transition-colors">
              Example
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <button
              onClick={onViewExample}
              className="hidden sm:inline-flex rounded-lg border border-slate-800 bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-300 hover:border-slate-700 hover:text-white transition-colors"
            >
              Example Brief
            </button>
            <button
              onClick={onStartAnalyzing}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-500 transition-colors"
            >
              Start Analyzing
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden px-6 pt-20 pb-24">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/25 via-slate-950 to-slate-950" />
        <div className="relative mx-auto max-w-4xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-medium text-indigo-300 mb-6"
          >
            <Layers className="h-3.5 w-3.5" />
            Multi-Stage Project Requirement Intelligence
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.05 }}
            className="text-4xl sm:text-6xl font-bold tracking-tight text-white leading-[1.1]"
          >
            Your client&apos;s idea.
            <br />
            <span className="bg-gradient-to-r from-indigo-400 via-sky-400 to-emerald-400 bg-clip-text text-transparent">
              Your project&apos;s clarity.
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.12 }}
            className="mx-auto mt-6 max-w-2xl text-lg text-slate-300 leading-relaxed"
          >
            Turn vague project requests into structured, evidence-backed briefs before a single
            line of code is written.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.18 }}
            className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <button
              onClick={onStartAnalyzing}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-base font-semibold text-white shadow-xl shadow-indigo-600/25 hover:bg-indigo-500 transition-all"
            >
              Start Analyzing
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={onViewExample}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-6 py-3.5 text-base font-medium text-slate-200 hover:border-slate-600 hover:bg-slate-800 transition-all"
            >
              View Example Analysis
            </button>
          </motion.div>

          <p className="mt-5 text-xs text-slate-500">
            Core Principle: Never convert an assumption into a confirmed client requirement.
          </p>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-t border-slate-800/80 bg-slate-900/30 px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">How BriefReady Works</h2>
            <p className="mt-3 text-slate-400">
              Instead of one generic prompt, BriefReady runs a specialized modular pipeline with
              strict quote verification.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-3"
              >
                <span className="inline-block font-mono text-xs font-semibold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 rounded-md px-2.5 py-1">
                  STEP {item.step}
                </span>
                <h3 className="text-lg font-semibold text-white">{item.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Feature Showcase */}
      <section id="features" className="px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              Built for Real-World Requirement Intelligence
            </h2>
            <p className="mt-3 text-slate-400">
              Every output distinguishes what the client explicitly said from what still needs a
              decision.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 hover:border-slate-700 transition-colors"
                >
                  <div
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${feat.accent} mb-4`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold text-white">{feat.title}</h3>
                  <p className="mt-2 text-sm text-slate-400 leading-relaxed">{feat.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Example Analysis Preview */}
      <section id="example" className="border-t border-slate-800/80 bg-slate-900/30 px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white">
                See the Difference in Action
              </h2>
              <p className="mt-2 text-slate-400">
                From a 4-sentence vague email to an evidence-backed brief with caught
                contradictions.
              </p>
            </div>
            <button
              onClick={onViewExample}
              className="inline-flex items-center gap-2 text-sm font-medium text-indigo-400 hover:text-indigo-300"
            >
              Open Full Interactive Example
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left: Raw Request */}
            <div className="rounded-2xl border border-slate-800 bg-slate-950 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Original Client Email
                </span>
                <span className="rounded-full bg-amber-500/10 border border-amber-500/20 px-2.5 py-0.5 text-xs text-amber-300">
                  Unstructured Input
                </span>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed font-mono bg-slate-900/70 rounded-xl p-4 border border-slate-800">
                &ldquo;We need a <span className="text-amber-300 underline decoration-dotted">modern</span>{' '}
                e-commerce website{' '}
                <span className="text-amber-300 underline decoration-dotted">built quickly</span>.
                Shoppers should{' '}
                <span className="text-rose-300 underline decoration-wavy">
                  browse our catalog publicly without an account
                </span>
                , and we also want{' '}
                <span className="text-rose-300 underline decoration-wavy">
                  every page to require user login
                </span>
                . Please include{' '}
                <span className="text-emerald-300 underline">Stripe checkout</span> and{' '}
                <span className="text-amber-300 underline decoration-dotted">
                  all standard features
                </span>
                .&rdquo;
              </p>
            </div>

            {/* Right: BriefReady Intelligence */}
            <div className="rounded-2xl border border-slate-800 bg-slate-950 p-6 space-y-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                BriefReady Intelligence Output
              </span>

              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3.5 flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-emerald-300">
                    Confirmed Requirement (Quote-Verified)
                  </p>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Stripe checkout integration — backed by quote: &ldquo;include Stripe
                    checkout&rdquo;
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-3.5 flex items-start gap-3">
                <XCircle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-rose-300">Direct Contradiction Caught</p>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Public catalog browsing conflicts with requiring login on every page.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3.5 flex items-start gap-3">
                <GitBranch className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-amber-300">
                    3 Ambiguities &amp; 4 Missing Decisions
                  </p>
                  <p className="text-xs text-slate-300 mt-0.5">
                    &ldquo;Modern&rdquo;, &ldquo;built quickly&rdquo;, and &ldquo;all standard
                    features&rdquo; converted into non-technical client questions.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {BENEFITS.map((b) => (
              <div key={b.title} className="space-y-2">
                <h3 className="text-lg font-semibold text-white">{b.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{b.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 px-6 py-8">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2 text-slate-400 font-medium">
            <ShieldCheck className="h-4 w-4 text-indigo-400" />
            BriefReady — Project Requirement Intelligence Platform
          </div>
          <p>Evidence-backed scope clarity before a single line of code is written.</p>
        </div>
      </footer>
    </div>
  );
}
