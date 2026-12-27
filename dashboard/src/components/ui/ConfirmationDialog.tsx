import { X } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from './dialog.tsx';

interface ConfirmationDialogProps {
  open: boolean;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmationDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  destructive = false,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmationDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const focusBeforeDialogRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    if (busy) dialogRef.current?.focus();
    else cancelRef.current?.focus();
  }, [open, busy]);

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !busy) onCancel();
      }}
    >
      <DialogContent
        ref={dialogRef}
        tabIndex={-1}
        className="max-w-md"
        onOpenAutoFocus={(event) => {
          const activeElement = document.activeElement;
          focusBeforeDialogRef.current =
            activeElement instanceof HTMLElement ? activeElement : null;
          event.preventDefault();
          if (busy) dialogRef.current?.focus();
          else cancelRef.current?.focus();
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          const previousFocus = focusBeforeDialogRef.current;
          if (previousFocus?.isConnected) {
            globalThis.requestAnimationFrame(() => {
              if (previousFocus.isConnected) previousFocus.focus();
            });
          }
        }}
        onEscapeKeyDown={(event) => {
          if (busy) event.preventDefault();
        }}
        onInteractOutside={(event) => {
          if (busy) event.preventDefault();
        }}
      >
        <div className="flex items-start justify-between gap-4">
          <DialogTitle className="text-lg font-semibold text-[#17211D]">{title}</DialogTitle>
          <DialogClose asChild>
            <button
              type="button"
              disabled={busy}
              className="grid size-9 shrink-0 place-items-center rounded-md text-[#68736D] outline-none hover:bg-[#F7F8F5] focus-visible:ring-2 focus-visible:ring-[#2F654D] disabled:opacity-50"
              aria-label="Close"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </DialogClose>
        </div>
        <DialogDescription asChild>
          <div className="text-sm leading-6 text-[#68736D]">{description}</div>
        </DialogDescription>
        <div className="mt-6 flex justify-end gap-2">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="h-10 rounded-md border border-[#DDE3DD] px-4 text-sm font-semibold text-[#17211D] outline-none hover:bg-[#F7F8F5] focus-visible:ring-2 focus-visible:ring-[#2F654D] disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`h-10 rounded-md px-4 text-sm font-semibold text-white outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 ${
              destructive
                ? 'bg-red-700 hover:bg-red-800 focus-visible:ring-red-700'
                : 'bg-[#2F654D] hover:bg-[#24533F] focus-visible:ring-[#2F654D]'
            }`}
          >
            {busy ? 'Please wait...' : confirmLabel}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
