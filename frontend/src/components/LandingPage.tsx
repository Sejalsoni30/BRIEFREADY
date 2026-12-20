import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  FileSearch,
  AlertTriangle,
  GitBranch,
  HelpCircle,
  Radar,
  Sparkles,
  Quote,
  XCircle,
  Github,
  ExternalLink,
} from 'lucide-react';
import DocumentIntelligenceBg from './DocumentIntelligenceBg.js';
import BriefReadyLogo from './BriefReadyLogo.js';
import TermsModal from './TermsModal.js';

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
    iconClass: 'text-[#16A34A] bg-[#16A34A]/10 border-[#16A34A]/20',
  },
  {
    icon: Sparkles,
    title: 'Ambiguity Intelligence',
    description:
      'Flags vague phrases like "modern", "quickly", or "all standard features" and surfaces possible interpretations without guessing.',
    iconClass: 'text-[#D99A32] bg-[#D99A32]/10 border-[#D99A32]/25',
  },
  {
    icon: FileSearch,
    title: 'Missing Decision Detector',
    description:
      'Checks budget, timeline, authentication, content ownership, and deployment—surfacing only what matters for that specific project.',
    iconClass: 'text-[#3978E8] bg-[#3978E8]/10 border-[#3978E8]/20',
  },
  {
    icon: AlertTriangle,
    title: 'Contradiction Validator',
    description:
      'Detects conflicting client statements (e.g., public catalog vs. login on every page) with side-by-side source quotes.',
    iconClass: 'text-[#DC5555] bg-[#DC5555]/10 border-[#DC5555]/20',
  },
  {
    icon: Radar,
    title: 'Scope Risk Radar',
    description:
      'Highlights high-risk unresolved decisions before kickoff so freelancers and agencies can prevent scope creep early.',
    iconClass: 'text-[#69B9AD] bg-[#69B9AD]/15 border-[#69B9AD]/30',
  },
  {
    icon: HelpCircle,
    title: 'Client-Ready Questions',
    description:
      'Generates non-technical, non-repetitive clarification questions prioritized by critical blockers, scope, and timeline.',
    iconClass: 'text-[#3978E8] bg-[#3978E8]/10 border-[#3978E8]/20',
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
    ambiguity:
      '"modern", "built quickly", and "all standard features" flagged with 3 clarification questions.',
  },
  {
    id: 'dashboard',
    label: 'SaaS Dashboard',
    raw: 'I need a professional B2B analytics dashboard with all important features, real-time charts, role-based access, and CSV export. Make it scalable and secure.',
    confirmed: 'Real-time charts, role-based access & CSV export verified verbatim.',
    contradiction: 'No direct contradictions detected in the request.',
    ambiguity:
      '"all important features", "scalable", and "secure" converted into concrete SLA & auth questions.',
  },
  {
    id: 'vague',
    label: 'Ultra-Vague Email',
    raw: 'Build a modern website quickly for my consulting business. Make it look professional, fast, and user-friendly on mobile and desktop.',
    confirmed: 'Mobile & desktop support — quote: "on mobile and desktop"',
    contradiction: 'No contradictions detected, but 5 critical scope decisions are missing.',
    ambiguity:
      'Budget, deadline, page count, and brand references surfaced on the Scope Risk Radar.',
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
  const [termsOpen, setTermsOpen] = useState(false);
  const activePreview = INTERACTIVE_PREVIEWS[previewIdx];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#172554] selection:bg-[#3978E8]/15 selection:text-[#172554] overflow-x-hidden">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
          <div className="flex items-center gap-2.5">
            <BriefReadyLogo size="md" />
            <span className="text-lg font-semibold tracking-tight text-[#172554]">
              BriefReady
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#64748B]">
            <a href="#how-it-works" className="hover:text-[#172554] transition-colors">
              How It Works
            </a>
            <a href="#features" className="hover:text-[#172554] transition-colors">
              Capabilities
            </a>
            <a href="#example" className="hover:text-[#172554] transition-colors">
              Live Preview
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <button
              onClick={onViewExample}
              className="hidden sm:inline-flex rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm font-medium text-[#172554] hover:border-[#3978E8]/40 hover:bg-[#F8FAFC] transition-colors"
            >
              Example Brief
            </button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={onStartAnalyzing}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#3978E8] px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-[#3978E8]/25 hover:bg-[#2d68d4] transition-colors"
            >
              Analyze a Request
              <ArrowRight className="h-4 w-4" />
            </motion.button>
          </div>
        </div>
      </header>

      {/* Hero Section: Elevated Two-Column Split Layout */}
      <section className="relative overflow-hidden px-6 pt-14 pb-16 lg:pt-20 lg:pb-20 border-b border-[#E2E8F0] bg-[#F8FAFC]">
        <DocumentIntelligenceBg />

        <div className="relative z-10 mx-auto max-w-6xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Left Column: Editorial Headline, CTAs & Proof Strip */}
            <div className="lg:col-span-6 text-center lg:text-left">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                className="inline-flex items-center gap-2 rounded-full border border-[#69B9AD]/45 bg-white/95 backdrop-blur-sm px-3.5 py-1.5 text-xs font-semibold text-[#172554] shadow-[0_2px_12px_rgba(23,37,84,0.05)] mb-6"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#16A34A] opacity-60" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#16A34A]" />
                </span>
                <span>CodeWarriors Round 2 · Evidence-Backed AI Briefs</span>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 220, damping: 24, delay: 0.05 }}
                className="text-4xl sm:text-5xl xl:text-[3.55rem] font-extrabold tracking-[-0.03em] text-[#172554] leading-[1.06]"
              >
                Turn vague requests into{' '}
                <span className="relative inline-block">
                  <span className="bg-gradient-to-r from-[#3978E8] via-[#2F6FE0] to-[#4FA79B] bg-clip-text text-transparent">
                    crystal-clear
                  </span>
                  <motion.span
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.65, delay: 0.35, ease: 'easeOut' }}
                    className="hidden sm:block origin-left absolute -bottom-1 left-0 right-0 h-[3px] rounded-full bg-gradient-to-r from-[#3978E8]/60 to-[#69B9AD]/70"
                  />
                </span>{' '}
                project briefs.
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.12 }}
                className="mt-6 max-w-xl mx-auto lg:mx-0 text-base sm:text-lg text-[#64748B] leading-relaxed"
              >
                Stop guessing what clients meant. Paste any email or chat note to extract
                quote-verified requirements, catch contradictions, map dependencies, and generate
                ready-to-send clarification questions before coding begins.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.2 }}
                className="mt-8 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3"
              >
                <motion.button
                  whileHover={{ scale: 1.02, y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={onStartAnalyzing}
                  className="group w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#4584F0] to-[#2F6FE0] px-6 py-3.5 text-sm sm:text-base font-semibold text-white shadow-[0_8px_24px_rgba(57,120,232,0.32)] hover:brightness-105 transition-all"
                >
                  Analyze a Request
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02, y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={onViewExample}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-6 py-3.5 text-sm sm:text-base font-semibold text-[#172554] shadow-sm hover:border-[#3978E8]/40 hover:bg-[#F8FAFC] transition-all"
                >
                  <Sparkles className="h-4 w-4 text-[#3978E8]" />
                  Try Example Brief
                </motion.button>
              </motion.div>

              {/* Fact-based Capability Proof Strip */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.28 }}
                className="mt-8 grid grid-cols-3 gap-3 max-w-md mx-auto lg:mx-0 pt-6 border-t border-[#E2E8F0]"
              >
                <div className="text-center lg:text-left">
                  <div className="text-lg sm:text-xl font-bold text-[#172554]">9 Stages</div>
                  <div className="text-[11px] font-medium text-[#64748B]">Modular AI Pipeline</div>
                </div>
                <div className="text-center lg:text-left border-x border-[#E2E8F0] px-2">
                  <div className="text-lg sm:text-xl font-bold text-[#16A34A]">Verbatim</div>
                  <div className="text-[11px] font-medium text-[#64748B]">Quote Evidence Gate</div>
                </div>
                <div className="text-center lg:text-left pl-1">
                  <div className="text-lg sm:text-xl font-bold text-[#3978E8]">No Login</div>
                  <div className="text-[11px] font-medium text-[#64748B]">Instant Brief Export</div>
                </div>
              </motion.div>
            </div>

            {/* Right Column: Layered Glassmorphic Illustration Showcase */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 190, damping: 24, delay: 0.14 }}
              className="lg:col-span-6 relative mt-4 lg:mt-0"
            >
              {/* Soft Ambient Blue/Mint Back Glow */}
              <div className="pointer-events-none absolute -inset-6 rounded-[2rem] bg-gradient-to-tr from-[#3978E8]/15 via-[#69B9AD]/15 to-white/0 blur-2xl" />

              {/* Layered Depth Backplate */}
              <div className="hidden sm:block absolute inset-2 translate-x-3 translate-y-3 rounded-3xl border border-[#E2E8F0]/80 bg-gradient-to-br from-[#3978E8]/[0.05] to-[#69B9AD]/[0.08]" />

              {/* Main Presentation Frame with Browser Chrome */}
              <div className="relative rounded-3xl border border-[#E2E8F0] bg-white/95 backdrop-blur-md shadow-[0_24px_60px_rgba(23,37,84,0.10)] overflow-hidden">
                <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC]/90 px-4 py-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#DC5555]/70" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#D99A32]/70" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#16A34A]/70" />
                  </div>
                  <div className="rounded-md border border-[#E2E8F0] bg-white px-2.5 py-0.5 text-[10px] font-mono text-[#64748B]">
                    briefready · evidence-gate
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#16A34A]">
                    <CheckCircle2 className="h-3 w-3" />
                    Verified
                  </span>
                </div>

                <div className="p-2.5 sm:p-3 bg-gradient-to-b from-white to-[#F8FAFC]">
                  <img
                    src="/hero-brief-intelligence.jpg"
                    alt="BriefReady structured project brief intelligence illustration"
                    className="w-full h-auto rounded-2xl object-cover border border-[#E2E8F0]/70"
                  />
                </div>
              </div>

              {/* Floating Card 1: Top-Left Quote Verification */}
              <motion.div
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
                className="hidden sm:flex items-center gap-2.5 absolute -top-5 -left-4 rounded-2xl border border-[#E2E8F0] bg-white/95 backdrop-blur-md px-3.5 py-2.5 shadow-[0_12px_30px_rgba(23,37,84,0.09)]"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#16A34A]/10 text-[#16A34A]">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-[11px] font-bold text-[#172554]">REQ-01 Verified</div>
                  <div className="text-[10px] font-mono text-[#64748B]">
                    &ldquo;Stripe checkout&rdquo;
                  </div>
                </div>
              </motion.div>

              {/* Floating Card 2: Bottom-Left Contradiction Alert */}
              <motion.div
                animate={{ y: [0, 6, 0] }}
                transition={{ duration: 7, delay: 1.2, repeat: Infinity, ease: 'easeInOut' }}
                className="hidden sm:flex items-center gap-2.5 absolute -bottom-5 -left-3 rounded-2xl border border-[#DC5555]/25 bg-white/95 backdrop-blur-md px-3.5 py-2.5 shadow-[0_12px_30px_rgba(220,85,85,0.10)]"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#DC5555]/10 text-[#DC5555]">
                  <AlertTriangle className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-[11px] font-bold text-[#172554]">Conflict Caught</div>
                  <div className="text-[10px] text-[#64748B]">Public vs. Login wall</div>
                </div>
              </motion.div>

              {/* Floating Card 3: Bottom-Right Pipeline Progress */}
              <motion.div
                animate={{ y: [0, -5, 0] }}
                transition={{ duration: 6.5, delay: 0.6, repeat: Infinity, ease: 'easeInOut' }}
                className="hidden sm:block absolute -bottom-5 -right-3 w-44 rounded-2xl border border-[#E2E8F0] bg-white/95 backdrop-blur-md px-3.5 py-2.5 shadow-[0_12px_30px_rgba(23,37,84,0.09)]"
              >
                <div className="flex items-center justify-between text-[10px] font-semibold">
                  <span className="text-[#172554]">Evidence Pipeline</span>
                  <span className="text-[#3978E8]">9 / 9</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
                  <motion.div
                    initial={{ width: '25%' }}
                    animate={{ width: '100%' }}
                    transition={{ duration: 1.4, delay: 0.5, ease: 'easeOut' }}
                    className="h-full rounded-full bg-gradient-to-r from-[#3978E8] to-[#69B9AD]"
                  />
                </div>
              </motion.div>
            </motion.div>
          </div>

          {/* Bottom Hero Rail: 9-Stage Pipeline Overview */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.35 }}
            className="mt-16 pt-6 border-t border-[#E2E8F0]"
          >
            <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-medium text-[#64748B]">
              <span className="mr-1 text-[10px] font-bold uppercase tracking-wider text-[#172554]">
                Pipeline:
              </span>
              {[
                '1. Understand',
                '2. Extract',
                '3. Ambiguities',
                '4. Missing Info',
                '5. Contradictions',
                '6. Dependencies',
                '7. Questions',
                '8. Deliverables',
                '9. Evidence Gate',
              ].map((stepLabel, i) => (
                <span key={stepLabel} className="inline-flex items-center gap-2">
                  <span className="rounded-full border border-[#E2E8F0] bg-white px-2.5 py-1 text-[#172554] shadow-[0_1px_4px_rgba(23,37,84,0.03)]">
                    {stepLabel}
                  </span>
                  {i < 8 && <span className="text-[#CBD5E1] hidden sm:inline">&rarr;</span>}
                </span>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="bg-white px-6 py-20 border-b border-[#E2E8F0]">
        <div className="mx-auto max-w-6xl">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#3978E8]">
              Workflow
            </span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-[#172554]">
              How BriefReady Works
            </h2>
            <p className="mt-3 text-[#64748B]">
              Instead of one generic prompt, BriefReady runs a specialized modular pipeline with
              strict quote verification.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STEPS.map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.08 }}
                whileHover={{ y: -3 }}
                className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 space-y-3 hover:border-[#3978E8]/40 hover:bg-white hover:shadow-md transition-all"
              >
                <span className="inline-block font-mono text-xs font-semibold text-[#3978E8] bg-[#3978E8]/10 border border-[#3978E8]/20 rounded-md px-2.5 py-1">
                  STEP {item.step}
                </span>
                <h3 className="text-lg font-semibold text-[#172554]">{item.title}</h3>
                <p className="text-sm text-[#64748B] leading-relaxed">{item.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Feature Showcase */}
      <section id="features" className="bg-[#F8FAFC] px-6 py-20 border-b border-[#E2E8F0]">
        <div className="mx-auto max-w-6xl">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#69B9AD]">
              Intelligence Modules
            </span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-[#172554]">
              Built for Real-World Requirement Intelligence
            </h2>
            <p className="mt-3 text-[#64748B]">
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
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.05 }}
                  whileHover={{ y: -3 }}
                  className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm hover:shadow-md hover:border-[#3978E8]/35 transition-all"
                >
                  <div
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${feat.iconClass} mb-4`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold text-[#172554]">{feat.title}</h3>
                  <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
                    {feat.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Interactive Example Analysis Preview */}
      <section id="example" className="bg-white px-6 py-20 border-b border-[#E2E8F0]">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#3978E8]">
                Live Example
              </span>
              <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-[#172554]">
                Interactive Intelligence Preview
              </h2>
              <p className="mt-2 text-[#64748B]">
                Switch scenarios below to see how BriefReady separates confirmed quotes from
                ambiguities and conflicts.
              </p>
            </div>
            <button
              onClick={onViewExample}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#3978E8] hover:underline"
            >
              Open Full Interactive Workspace
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* Scenario Switcher Pills */}
          <div className="relative z-0 flex flex-wrap gap-2 mb-6">
            {INTERACTIVE_PREVIEWS.map((item, idx) => (
              <button
                key={item.id}
                onClick={() => setPreviewIdx(idx)}
                className={`relative rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                  previewIdx === idx
                    ? 'text-white'
                    : 'text-[#64748B] bg-[#F8FAFC] border border-[#E2E8F0] hover:text-[#172554]'
                }`}
              >
                {previewIdx === idx && (
                  <motion.span
                    layoutId="landingPreviewPill"
                    transition={{ type: 'spring', stiffness: 350, damping: 28 }}
                    className="absolute inset-0 z-0 rounded-xl bg-[#3978E8] shadow-sm"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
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
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                    Original Client Email
                  </span>
                  <span className="rounded-full bg-[#D99A32]/10 border border-[#D99A32]/30 px-2.5 py-0.5 text-xs font-medium text-[#D99A32]">
                    Unstructured Input
                  </span>
                </div>
                <p className="text-sm text-[#172554] leading-relaxed font-mono bg-white rounded-xl p-4 border border-[#E2E8F0]">
                  &ldquo;{activePreview.raw}&rdquo;
                </p>
              </div>

              {/* Right: BriefReady Intelligence */}
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 space-y-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  BriefReady Intelligence Output
                </span>

                <div className="rounded-xl border border-[#16A34A]/25 bg-white p-3.5 flex items-start gap-3 shadow-sm">
                  <CheckCircle2 className="h-5 w-5 text-[#16A34A] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-[#16A34A]">
                      Confirmed Requirement (Quote-Verified)
                    </p>
                    <p className="text-xs text-[#64748B] mt-0.5">{activePreview.confirmed}</p>
                  </div>
                </div>

                <div className="rounded-xl border border-[#DC5555]/25 bg-white p-3.5 flex items-start gap-3 shadow-sm">
                  <XCircle className="h-5 w-5 text-[#DC5555] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-[#DC5555]">Contradiction Check</p>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      {activePreview.contradiction}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-[#D99A32]/30 bg-white p-3.5 flex items-start gap-3 shadow-sm">
                  <GitBranch className="h-5 w-5 text-[#D99A32] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-[#D99A32]">
                      Ambiguities &amp; Missing Decisions
                    </p>
                    <p className="text-xs text-[#64748B] mt-0.5">{activePreview.ambiguity}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* Why BriefReady vs Single Prompt (Hackathon Comparison) */}
      <section className="bg-[#F8FAFC] px-6 py-20 border-b border-[#E2E8F0]">
        <div className="mx-auto max-w-6xl">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#3978E8]">
              Why Not Just Use a Chatbot?
            </span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-[#172554]">
              Purpose-Built for Trust &amp; Scope Accountability
            </h2>
            <p className="mt-3 text-[#64748B]">
              Generic single-prompt summaries blur facts with guesses. BriefReady enforces
              evidence verification at every step.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Single Prompt Card */}
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-4 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#64748B]">Single Generic Prompt</h3>
                <span className="rounded-full border border-[#DC5555]/25 bg-[#DC5555]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#DC5555]">
                  Risk of Hallucination
                </span>
              </div>
              <ul className="space-y-3 text-sm text-[#64748B]">
                {[
                  'Silently turns assumptions into promised deliverables',
                  'No verbatim quote verification against the client message',
                  'Misses hidden contradictions or missing budget/deadline',
                  'Returns a static wall of text you cannot edit or revert',
                  'Opaque "looks good" summary with no clarity metric',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <XCircle className="h-4 w-4 text-[#DC5555]/80 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* BriefReady Card */}
            <div className="rounded-2xl border border-[#3978E8]/35 bg-gradient-to-br from-white via-white to-[#3978E8]/[0.04] p-6 space-y-4 shadow-md shadow-[#3978E8]/[0.06]">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#172554]">
                  BriefReady 9-Stage Pipeline
                </h3>
                <span className="rounded-full border border-[#16A34A]/30 bg-[#16A34A]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#16A34A]">
                  Evidence-Backed
                </span>
              </div>
              <ul className="space-y-3 text-sm text-[#172554]">
                {[
                  'Deterministic Evidence Gate downgrades unquoted claims',
                  'Click any quote to highlight it inside the read-only source',
                  'Dual-quote contradictions + mandatory budget/timeline checks',
                  'Inline Edit / Save / Cancel / Revert across all 7 brief tabs',
                  'Transparent formula Clarity Index + Risk Radar + Diff View',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Verified Engineering Rigor & Clarity Formula */}
      <section className="bg-white px-6 py-20 border-b border-[#E2E8F0]">
        <div className="mx-auto max-w-6xl space-y-10">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { value: '8 / 8', label: 'Live LLM Scenarios Passed', sub: '0 bad confirmed quotes', accent: 'text-[#16A34A]' },
              { value: '12 / 12', label: 'Automated Tests Passing', sub: '4 shared + 8 backend', accent: 'text-[#3978E8]' },
              { value: '4 Models', label: 'Gemini Fallback Chain', sub: '30s timeout + backoff', accent: 'text-[#69B9AD]' },
              { value: '15 Cases', label: 'Evaluation Benchmark', sub: 'Vague to contradictory', accent: 'text-[#172554]' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 space-y-1"
              >
                <div className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${stat.accent}`}>
                  {stat.value}
                </div>
                <div className="text-xs font-semibold text-[#172554]">{stat.label}</div>
                <div className="text-[11px] text-[#64748B]">{stat.sub}</div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-xl">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#3978E8]">
                Transparent Scoring Methodology
              </span>
              <h3 className="text-lg font-bold text-[#172554]">
                No Black-Box Confidence Numbers
              </h3>
              <p className="text-sm text-[#64748B] leading-relaxed">
                Our Clarity Index is a deterministic ratio computed from verified facts versus open
                gaps. Contradictions carry a 3× weight because conflicting rules block development.
                Returns <code className="font-mono text-xs bg-white px-1.5 py-0.5 rounded border border-[#E2E8F0]">0</code> when no confirmed requirements exist.
              </p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-3.5 font-mono text-xs text-[#172554] shadow-sm overflow-x-auto">
              round(100 × confirmed ÷ (confirmed + 3×contradictions + unresolved + missing + unverified))
            </div>
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="bg-[#F8FAFC] px-6 py-20 border-b border-[#E2E8F0]">
        <div className="mx-auto max-w-6xl space-y-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {BENEFITS.map((b) => (
              <div
                key={b.title}
                className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-2 shadow-sm"
              >
                <h3 className="text-lg font-semibold text-[#172554]">{b.title}</h3>
                <p className="text-sm text-[#64748B] leading-relaxed">{b.description}</p>
              </div>
            ))}
          </div>

          {/* High-Impact Final CTA Band */}
          <div className="rounded-3xl border border-[#3978E8]/25 bg-gradient-to-r from-[#3978E8]/[0.06] via-white to-[#69B9AD]/[0.10] p-8 sm:p-12 text-center shadow-sm">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#172554]">
              Ready to test BriefReady on a real client message?
            </h2>
            <p className="mt-3 max-w-xl mx-auto text-sm sm:text-base text-[#64748B]">
              Paste any vague request, watch all 9 stages execute live, edit deliverables inline,
              and export an evidence-backed brief in under a minute.
            </p>
            <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
              <motion.button
                whileHover={{ scale: 1.02, y: -1 }}
                whileTap={{ scale: 0.98 }}
                onClick={onStartAnalyzing}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#3978E8] px-7 py-3.5 text-sm sm:text-base font-semibold text-white shadow-md shadow-[#3978E8]/25 hover:bg-[#2d68d4] transition-all"
              >
                Analyze a Request
                <ArrowRight className="h-4 w-4" />
              </motion.button>
              <button
                onClick={onViewExample}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-7 py-3.5 text-sm sm:text-base font-semibold text-[#172554] hover:border-[#3978E8]/40 transition-colors"
              >
                Load Example Brief
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Professional SaaS Footer */}
      <footer className="border-t border-[#E2E8F0] bg-white px-6 pt-12 pb-8">
        <div className="mx-auto max-w-6xl">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-[#E2E8F0]">
            {/* Brand & Mission */}
            <div className="md:col-span-5 space-y-3">
              <div className="flex items-center gap-2.5 text-[#172554] font-semibold text-base">
                <BriefReadyLogo size="sm" />
                <span>BriefReady</span>
              </div>
              <p className="text-sm text-[#64748B] leading-relaxed max-w-sm">
                Evidence-backed project requirement intelligence. Turn vague client requests into
                clear, structured briefs before a single line of code is written.
              </p>
            </div>

            {/* Product Links */}
            <div className="md:col-span-3 space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#172554]">
                Platform
              </h4>
              <ul className="space-y-2 text-sm text-[#64748B]">
                <li>
                  <a href="#how-it-works" className="hover:text-[#3978E8] transition-colors">
                    How It Works
                  </a>
                </li>
                <li>
                  <a href="#features" className="hover:text-[#3978E8] transition-colors">
                    Capabilities
                  </a>
                </li>
                <li>
                  <a href="#example" className="hover:text-[#3978E8] transition-colors">
                    Live Preview
                  </a>
                </li>
                <li>
                  <button
                    onClick={onStartAnalyzing}
                    className="hover:text-[#3978E8] transition-colors"
                  >
                    Analyze a Request
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => setTermsOpen(true)}
                    className="hover:text-[#3978E8] transition-colors"
                  >
                    Terms &amp; Conditions
                  </button>
                </li>
              </ul>
            </div>

            {/* GitHub & Author */}
            <div className="md:col-span-4 space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#172554]">
                Open Source &amp; Author
              </h4>
              <div className="space-y-2.5">
                <a
                  href="https://github.com/Sejalsoni30/BRIEFREADY"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-medium text-[#172554] hover:border-[#3978E8]/40 hover:bg-white transition-all"
                >
                  <span className="inline-flex items-center gap-2">
                    <Github className="h-4 w-4 text-[#3978E8]" />
                    GitHub Repository
                  </span>
                  <ExternalLink className="h-3.5 w-3.5 text-[#64748B]" />
                </a>
                <a
                  href="https://github.com/Sejalsoni30"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-medium text-[#172554] hover:border-[#69B9AD]/50 hover:bg-white transition-all"
                >
                  <span className="inline-flex items-center gap-2">
                    <Github className="h-4 w-4 text-[#69B9AD]" />
                    Sejal Soni (@Sejalsoni30)
                  </span>
                  <ExternalLink className="h-3.5 w-3.5 text-[#64748B]" />
                </a>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64748B]">
            <p>
              Built by{' '}
              <a
                href="https://github.com/Sejalsoni30"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#172554] hover:text-[#3978E8]"
              >
                Sejal Soni
              </a>{' '}
              · BriefReady Project Intelligence Platform
            </p>
            <div className="flex items-center gap-4">
              <button
                onClick={() => setTermsOpen(true)}
                className="hover:text-[#3978E8] underline-offset-4 hover:underline transition-colors"
              >
                Terms &amp; Conditions
              </button>
              <span>·</span>
              <p>Never convert an assumption into a confirmed requirement.</p>
            </div>
          </div>
        </div>
      </footer>

      <TermsModal open={termsOpen} onClose={() => setTermsOpen(false)} />
    </div>
  );
}
