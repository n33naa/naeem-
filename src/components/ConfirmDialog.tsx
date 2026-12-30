import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'إلغاء',
  danger = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      onCancel={onCancel}
      className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-[#E5E0D8] bg-white p-0 text-[#1F2421] shadow-xl backdrop:bg-[#1F2421]/40 backdrop:backdrop-blur-[2px]"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 id="confirm-dialog-title" className="font-display text-2xl font-bold text-[#1F2421]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            aria-label="إغلاق"
            className="rounded-lg p-1.5 text-[#5A605C] hover:bg-[#F3F0EA] hover:text-[#1F2421] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-[#5A605C]">{description}</p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[42px] rounded-lg border border-[#E5E0D8] bg-white px-5 py-2 text-sm font-medium text-[#1F2421] transition-colors hover:bg-[#F3F0EA] cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[42px] rounded-lg px-5 py-2 text-sm font-medium text-white transition-colors cursor-pointer ${
              danger
                ? 'bg-[#9E2A2B] hover:bg-[#7F2021]'
                : 'bg-[#145A52] hover:bg-[#0F4640]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
