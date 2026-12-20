import { AnimatePresence, motion } from 'framer-motion';
import { Check, Pencil, RotateCcw, X } from 'lucide-react';

export function EditedBadge() {
  return (
    <span className="inline-flex items-center rounded-md border border-[#3978E8]/30 bg-[#3978E8]/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#3978E8]">
      Edited
    </span>
  );
}

interface ItemEditActionsProps {
  isEditing: boolean;
  isEdited: boolean;
  canRevert: boolean;
  onEdit: () => void;
  onSave: () => void;
  onCancel: () => void;
  onRevert: () => void;
  label?: string;
}

export function ItemEditActions({
  isEditing,
  isEdited,
  canRevert,
  onEdit,
  onSave,
  onCancel,
  onRevert,
  label = 'item',
}: ItemEditActionsProps) {
  if (isEditing) {
    return (
      <div className="inline-flex items-center gap-1">
        <button
          type="button"
          onClick={onSave}
          className="inline-flex items-center gap-1 rounded-md border border-[#16A34A]/40 bg-[#16A34A]/10 px-2 py-1 text-[11px] font-semibold text-[#16A34A] hover:bg-[#16A34A]/20 transition-colors"
          title={`Save ${label}`}
        >
          <Check className="h-3 w-3" />
          Save
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-[11px] font-medium text-[#64748B] hover:text-[#172554] transition-colors"
          title={`Cancel editing ${label}`}
        >
          <X className="h-3 w-3" />
          Cancel
        </button>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1">
      {isEdited && canRevert && (
        <button
          type="button"
          onClick={onRevert}
          className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-[11px] font-medium text-[#64748B] hover:border-[#D99A32]/50 hover:text-[#D99A32] transition-colors"
          title={`Revert ${label} to AI-generated value`}
        >
          <RotateCcw className="h-3 w-3" />
          Revert
        </button>
      )}
      <button
        type="button"
        onClick={onEdit}
        className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-[11px] font-medium text-[#64748B] hover:border-[#3978E8]/40 hover:text-[#172554] transition-colors"
        title={`Edit ${label}`}
      >
        <Pencil className="h-3 w-3" />
        Edit
      </button>
    </div>
  );
}

interface ToastNotificationProps {
  message: string | null;
}

export function ToastNotification({ message }: ToastNotificationProps) {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          transition={{ duration: 0.18 }}
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-xl border border-[#172554]/10 bg-[#172554] px-4 py-2.5 text-xs font-semibold text-white shadow-xl"
        >
          <Check className="h-3.5 w-3.5 text-[#69B9AD]" />
          <span>{message}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
