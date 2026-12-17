import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FileText, X } from 'lucide-react';

interface TermsModalProps {
  open: boolean;
  onClose: () => void;
}

export default function TermsModal({ open, onClose }: TermsModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#172554]/30 backdrop-blur-sm p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', stiffness: 300, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-[#E2E8F0] px-6 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#3978E8]/10 text-[#3978E8]">
                  <FileText className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-[#172554]">
                    Terms &amp; Conditions
                  </h2>
                  <p className="text-xs text-[#64748B]">BriefReady Project Intelligence Platform</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1.5 text-[#64748B] hover:text-[#172554] transition-colors"
                aria-label="Close Terms and Conditions"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="overflow-y-auto px-6 py-5 space-y-5 text-sm text-[#64748B] leading-relaxed">
              <section className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[#172554]">
                  1. Acceptance of Terms
                </h3>
                <p>
                  By accessing or using BriefReady, you agree to these Terms &amp; Conditions. If
                  you do not agree with any part of these terms, please discontinue use of the
                  platform.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[#172554]">
                  2. Decision-Support Nature &amp; AI Outputs
                </h3>
                <p>
                  BriefReady analyzes unstructured project requests using large language models and
                  deterministic quote validation. While confirmed requirements are checked against
                  your original text, AI-proposed deliverables, interpretations, Clarity Index
                  scores, and Scope Risk Radar items are advisory only—they do not constitute legal
                  contracts, binding quotes, or guarantees of project success.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[#172554]">
                  3. Human Review Responsibility
                </h3>
                <p>
                  You remain responsible for reviewing all extracted requirements, resolving flagged
                  ambiguities and contradictions, and obtaining explicit written sign-off from your
                  client before beginning development or committing to timelines and budgets.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[#172554]">
                  4. Data Handling &amp; Privacy
                </h3>
                <p>
                  Submitted request text is transmitted securely to the configured backend AI
                  provider solely to generate your analysis. Edited project briefs are stored
                  locally in your browser&apos;s <code className="text-xs font-mono bg-[#F8FAFC] px-1 py-0.5 rounded border border-[#E2E8F0]">localStorage</code>. Do not submit regulated
                  sensitive data, credentials, or confidential secrets unless authorized to do so.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[#172554]">
                  5. Ownership &amp; Acceptable Use
                </h3>
                <p>
                  You retain full ownership of your original client requests and exported briefs.
                  You agree not to abuse, reverse-engineer, or bypass API rate limits on hosted
                  instances of BriefReady.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[#172554]">
                  6. Limitation of Liability
                </h3>
                <p>
                  BriefReady is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo;
                  basis without warranties of any kind. The author and contributors are not liable
                  for project delays, scope disputes, or damages arising from reliance on generated
                  outputs.
                </p>
              </section>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-end border-t border-[#E2E8F0] px-6 py-3.5 bg-[#F8FAFC] rounded-b-2xl">
              <button
                onClick={onClose}
                className="rounded-xl bg-[#3978E8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2d68d4] transition-colors"
              >
                I Understand
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
