import { motion } from 'framer-motion';
import { Award, Briefcase, UserCheck } from 'lucide-react';

export type WorkspaceMode = 'freelancer' | 'client' | 'judge';

interface WorkspaceModeSwitcherProps {
  mode: WorkspaceMode;
  onChange: (mode: WorkspaceMode) => void;
}

const MODES: {
  id: WorkspaceMode;
  label: string;
  hint: string;
  icon: typeof Briefcase;
}[] = [
  {
    id: 'freelancer',
    label: 'Freelancer',
    hint: 'Full editing, risk radar, dependencies & AI tools',
    icon: Briefcase,
  },
  {
    id: 'client',
    label: 'Client',
    hint: 'Clean plain-language sign-off view for clients',
    icon: UserCheck,
  },
  {
    id: 'judge',
    label: 'Judge',
    hint: 'Live Evidence Gate audit & Clarity formula breakdown',
    icon: Award,
  },
];

export default function WorkspaceModeSwitcher({ mode, onChange }: WorkspaceModeSwitcherProps) {
  return (
    <div
      role="tablist"
      aria-label="Workspace view mode"
      className="inline-flex items-center gap-0.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 shrink-0"
    >
      {MODES.map((item) => {
        const Icon = item.icon;
        const active = mode === item.id;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            title={item.hint}
            onClick={() => onChange(item.id)}
            className={`relative inline-flex items-center gap-1 rounded-lg px-2 sm:px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
              active ? 'text-white' : 'text-[#64748B] hover:text-[#172554]'
            }`}
          >
            {active && (
              <motion.span
                layoutId="workspaceModePill"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className={`absolute inset-0 z-0 rounded-lg shadow-sm ${
                  item.id === 'judge'
                    ? 'bg-[#172554]'
                    : item.id === 'client'
                    ? 'bg-[#16A34A]'
                    : 'bg-[#3978E8]'
                }`}
              />
            )}
            <Icon className="relative z-10 h-3 w-3 shrink-0" />
            <span className="relative z-10">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}
