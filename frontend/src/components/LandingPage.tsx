import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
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
  Zap,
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
    accent: 'text-emerald-300 bg-emerald-500/15 border-emerald-400/30',
    glow: 'hover:border-emerald-400/40 hover:shadow-emerald-500/10',
  },
  {
    icon: Sparkles,
    title: 'Ambiguity Intelligence',
    description:
      'Flags vague phrases like "modern", "quickly", or "all standard features" and surfaces possible interpretations without guessing.',
    accent: 'text-[#eaff4f] bg-[#eaff4f]/10 border-[#eaff4f]/30',
    glow: 'hover:border-[#eaff4f]/40 hover:shadow-[#eaff4f]/10',
  },
  {
    icon: FileSearch,
    title: 'Missing Decision Detector',
    description:
      'Checks budget, timeline, authentication, content ownership, and deployment—surfacing only what matters for that specific project.',
    accent: 'text-sky-300 bg-sky-500/15 border-sky-400/30',
    glow: 'hover:border-sky-400/40 hover:shadow-sky-500/10',
  },
  {
    icon: AlertTriangle,
    title: 'Contradiction Validator',
    description:
      'Detects conflicting client statements (e.g., public catalog vs. login on every page) with side-by-side source quotes.',
    accent: 'text-rose-300 bg-rose-500/15 border-rose-400/30',
    glow: 'hover:border-rose-400/40 hover:shadow-rose-500/10',
  },
  {
    icon: Radar,
    title: 'Scope Risk Radar',
    description:
      'Highlights high-risk unresolved decisions before kickoff so freelancers and agencies can prevent scope creep early.',
    accent: 'text-[#93b4ff] bg-[#243eea]/20 border-[#4f6bff]/35',
    glow: 'hover:border-[#4f6bff]/50 hover:shadow-[#243eea]/15',
  },
  {
    icon: HelpCircle,
    title: 'Client-Ready Questions',
    description:
      'Generates non-technical, non-repetitive clarification questions prioritized by critical blockers, scope, and timeline.',
    accent: 'text-violet-300 bg-violet-500/15 border-violet-400/30',
    glow: 'hover:border-violet-400/40 hover:shadow-violet-500/10',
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

const INTERACTIVE_PREVIEWS = [
  {
    id: 'ecommerce',
    label: 'E-Commerce Conflict',
    raw: 'We need a modern e-commerce website built quickly. Shoppers should browse our catalog publicly without an account, and we also want every page to require user login. Include Stripe checkout and all standard features.',
    confirmed: 'Stripe checkout integration — quote: "Include Stripe checkout"',
    contradiction: 'Public catalog browsing conflicts with requiring login on every page.',
    ambiguity: '"modern", "built quickly", and "all standard features" flagged with 3 clarification questions.',
  },
  {
    id: 'dashboard',
    label: 'SaaS Dashboard',
    raw: 'I need a professional B2B analytics dashboard with all important features, real-time charts, role-based access, and CSV export. Make it scalable and secure.',
    confirmed: 'Real-time charts, role-based access & CSV export verified verbatim.',
    contradiction: 'No direct contradictions detected in the request.',
    ambiguity: '"all important features", "scalable", and "secure" converted into concrete SLA & auth questions.',
  },
  {
    id: 'vague',
    label: 'Ultra-Vague Email',
    raw: 'Build a modern website quickly for my consulting business. Make it look professional, fast, and user-friendly on mobile and desktop.',
    confirmed: 'Mobile & desktop support — quote: "on mobile and desktop"',
    contradiction: 'No contradictions detected, but 5 critical scope decisions are missing.',
    ambiguity: 'Budget, deadline, page count, and brand references surfaced on the Scope Risk Radar.',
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
  const [previewIdx, setPreviewIdx] = useState(0);
  const activePreview = INTERACTIVE_PREVIEWS[previewIdx];

  return (
    <div className="min-h-screen bg-[#06080f] text-slate-100 selection:bg-[#243eea]/40 selection:text-white overflow-x-hidden">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#06080f]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#243eea] to-indigo-600 shadow-lg shadow-[#243eea]/30 text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <span className="text-lg font-semibold tracking-tight text-white">BriefReady</span>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-sm text-[#c3d9ff]/80">
            <a href="#how-it-works" className="hover:text-white transition-colors">
              How it works
            </a>
            <a href="#features" className="hover:text-white transition-colors">
              Features
            </a>
            <a href="#example" className="hover:text-white transition-colors">
              Live Preview
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={onViewExample}
              className="hidden sm:inline-flex rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm font-medium text-[#c3d9ff] hover:border-white/30 hover:text-white transition-colors"
            >
              Example Brief
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={onStartAnalyzing}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#243eea] px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-[#243eea]/35 hover:bg-[#324cf5] transition-colors"
            >
              Start Analyzing
              <ArrowRight className="h-4 w-4" />
            </motion.button>
          </div>
        </div>
      </header>

      {/* Hero Section with Animated Aurora Mesh */}
      <section className="relative overflow-hidden px-6 pt-20 pb-24">
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-[420px] w-[820px] rounded-full bg-gradient-to-r from-[#243eea]/35 via-cyan-500/20 to-[#eaff4f]/15 blur-[110px] aurora-glow" />

        <div className="relative mx-auto max-w-4xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            className="inline-flex items-center gap-2 rounded-full border border-[#eaff4f]/30 bg-[#eaff4f]/10 px-4 py-1.5 text-xs font-semibold text-[#eaff4f] mb-6"
          >
            <Zap className="h-3.5 w-3.5" />
            9-Stage AI Requirement Intelligence Engine
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 220, damping: 22, delay: 0.05 }}
            className="text-4xl sm:text-6xl font-bold tracking-tight text-white leading-[1.08]"
          >
            Your client&apos;s idea.
            <br />
            <span className="bg-gradient-to-r from-[#c3d9ff] via-[#4f7cff] to-[#eaff4f] bg-clip-text text-transparent">
              Your project&apos;s clarity.
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.14 }}
            className="mx-auto mt-6 max-w-2xl text-lg text-[#c3d9ff]/85 leading-relaxed"
          >
            Turn vague project requests into structured, evidence-backed briefs before a single
            line of code is written.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.22 }}
            className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <motion.button
              whileHover={{ scale: 1.03, y: -1 }}
              whileTap={{ scale: 0.97 }}
              onClick={onStartAnalyzing}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#243eea] to-indigo-600 px-7 py-3.5 text-base font-semibold text-white shadow-xl shadow-[#243eea]/35 hover:brightness-110 transition-all"
            >
              Start Analyzing
              <ArrowRight className="h-4 w-4" />
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02, y: -1 }}
              whileTap={{ scale: 0.98 }}
              onClick={onViewExample}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 backdrop-blur-md px-7 py-3.5 text-base font-medium text-[#c3d9ff] hover:border-white/30 hover:bg-white/10 hover:text-white transition-all"
            >
              View Example Analysis
            </motion.button>
          </motion.div>

          <p className="mt-6 text-xs text-slate-400">
            Core Principle:{' '}
            <span className="text-[#eaff4f]/90 font-medium">
              Never convert an assumption into a confirmed client requirement.
            </span>
          </p>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-t border-white/10 bg-white/[0.02] px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">How BriefReady Works</h2>
            <p className="mt-3 text-[#c3d9ff]/75">
              Instead of one generic prompt, BriefReady runs a specialized modular pipeline with
              strict quote verification.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STEPS.map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.08 }}
                whileHover={{ y: -4 }}
                className="rounded-2xl border border-white/10 bg-[#0b101d]/80 backdrop-blur-md p-6 space-y-3 hover:border-[#4f7cff]/40 transition-colors"
              >
                <span className="inline-block font-mono text-xs font-semibold text-[#eaff4f] bg-[#eaff4f]/10 border border-[#eaff4f]/25 rounded-md px-2.5 py-1">
                  STEP {item.step}
                </span>
                <h3 className="text-lg font-semibold text-white">{item.title}</h3>
                <p className="text-sm text-slate-300/80 leading-relaxed">{item.description}</p>
              </motion.div>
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
            <p className="mt-3 text-[#c3d9ff]/75">
              Every output distinguishes what the client explicitly said from what still needs a
              decision.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <motion.div
                  key={feat.title}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.05 }}
                  whileHover={{ y: -4 }}
                  className={`rounded-2xl border border-white/10 bg-[#0b101d]/75 backdrop-blur-md p-6 shadow-xl transition-all ${feat.glow}`}
                >
                  <div
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${feat.accent} mb-4`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold text-white">{feat.title}</h3>
                  <p className="mt-2 text-sm text-slate-300/80 leading-relaxed">
                    {feat.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Interactive Example Analysis Preview */}
      <section id="example" className="border-t border-white/10 bg-white/[0.02] px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white">
                Interactive Intelligence Preview
              </h2>
              <p className="mt-2 text-[#c3d9ff]/75">
                Switch scenarios below to see how BriefReady separates confirmed quotes from
                ambiguities and conflicts.
              </p>
            </div>
            <button
              onClick={onViewExample}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#eaff4f] hover:underline"
            >
              Open Full Interactive Workspace
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* Scenario Switcher Pills */}
          <div className="flex flex-wrap gap-2 mb-6">
            {INTERACTIVE_PREVIEWS.map((item, idx) => (
              <button
                key={item.id}
                onClick={() => setPreviewIdx(idx)}
                className={`relative rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                  previewIdx === idx
                    ? 'text-white'
                    : 'text-slate-400 bg-white/5 border border-white/10 hover:text-white'
                }`}
              >
                {previewIdx === idx && (
                  <motion.span
                    layoutId="landingPreviewPill"
                    transition={{ type: 'spring', stiffness: 350, damping: 28 }}
                    className="absolute inset-0 rounded-xl bg-[#243eea] shadow-lg shadow-[#243eea]/30 -z-10"
                  />
                )}
                {item.label}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activePreview.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22 }}
              className="grid grid-cols-1 lg:grid-cols-2 gap-6"
            >
              {/* Left: Raw Request */}
              <div className="rounded-2xl border border-white/10 bg-[#0b101d] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#c3d9ff]">
                    Original Client Email
                  </span>
                  <span className="rounded-full bg-[#eaff4f]/10 border border-[#eaff4f]/30 px-2.5 py-0.5 text-xs text-[#eaff4f]">
                    Unstructured Input
                  </span>
                </div>
                <p className="text-sm text-slate-200 leading-relaxed font-mono bg-[#06080f] rounded-xl p-4 border border-white/10">
                  &ldquo;{activePreview.raw}&rdquo;
                </p>
              </div>

              {/* Right: BriefReady Intelligence */}
              <div className="rounded-2xl border border-white/10 bg-[#0b101d] p-6 space-y-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#c3d9ff]">
                  BriefReady Intelligence Output
                </span>

                <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3.5 flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-300 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-emerald-200">
                      Confirmed Requirement (Quote-Verified)
                    </p>
                    <p className="text-xs text-slate-200/90 mt-0.5">{activePreview.confirmed}</p>
                  </div>
                </div>

                <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-3.5 flex items-start gap-3">
                  <XCircle className="h-5 w-5 text-rose-300 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-rose-200">Contradiction Check</p>
                    <p className="text-xs text-slate-200/90 mt-0.5">
                      {activePreview.contradiction}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-[#eaff4f]/30 bg-[#eaff4f]/10 p-3.5 flex items-start gap-3">
                  <GitBranch className="h-5 w-5 text-[#eaff4f] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-[#eaff4f]">
                      Ambiguities &amp; Missing Decisions
                    </p>
                    <p className="text-xs text-slate-200/90 mt-0.5">{activePreview.ambiguity}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* Benefits */}
      <section className="px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {BENEFITS.map((b) => (
              <div
                key={b.title}
                className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 space-y-2"
              >
                <h3 className="text-lg font-semibold text-white">{b.title}</h3>
                <p className="text-sm text-slate-300/80 leading-relaxed">{b.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 px-6 py-8">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2 text-slate-200 font-medium">
            <Layers className="h-4 w-4 text-[#4f7cff]" />
            BriefReady — Project Requirement Intelligence Platform
          </div>
          <p>Evidence-backed scope clarity before a single line of code is written.</p>
        </div>
      </footer>
    </div>
  );
}
