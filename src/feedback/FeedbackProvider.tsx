import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  FeedbackContext,
  type ConfirmOptions,
  type FeedbackApi,
  type ToastKind,
} from './FeedbackContext';

interface ToastItem {
  id: number;
  message: string;
  kind: ToastKind;
}

interface DialogState {
  message: string;
  confirmLabel: string;
  destructive: boolean;
}

const TOAST_STYLES: Record<ToastKind, string> = {
  success: 'bg-accent text-accent-ink',
  error: 'bg-red-500 text-white',
  info: 'bg-surface-2 border border-line text-ink',
};

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const nextId = useRef(0);
  const resolverRef = useRef<((value: boolean) => void) | null>(null);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, kind: ToastKind = 'info') => {
      const id = nextId.current++;
      // Keep at most 3 toasts on screen
      setToasts((prev) => [...prev.slice(-2), { id, message, kind }]);
      window.setTimeout(() => dismiss(id), kind === 'error' ? 6000 : 3000);
    },
    [dismiss],
  );

  const closeDialog = useCallback((result: boolean) => {
    resolverRef.current?.(result);
    resolverRef.current = null;
    setDialog(null);
  }, []);

  const confirm = useCallback(
    (message: string, options?: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        // If another dialog is still open, cancel it
        resolverRef.current?.(false);
        resolverRef.current = resolve;
        setDialog({
          message,
          confirmLabel: options?.confirmLabel ?? 'Confirm',
          destructive: options?.destructive ?? false,
        });
      }),
    [],
  );

  // Escape closes the dialog
  useEffect(() => {
    if (!dialog) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDialog(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dialog, closeDialog]);

  const api = useMemo<FeedbackApi>(() => ({ toast, confirm }), [toast, confirm]);

  return (
    <FeedbackContext.Provider value={api}>
      {children}

      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-0 z-50 flex flex-col items-center gap-2 px-4"
        style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.kind === 'error' ? 'alert' : 'status'}
            className={`pointer-events-auto flex w-full max-w-sm animate-fade-in items-start justify-between gap-3 rounded-xl px-4 py-3 text-sm font-medium shadow-lg ${TOAST_STYLES[t.kind]}`}
          >
            <span>{t.message}</span>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss notification"
              className="-mr-1 px-1 text-lg leading-none opacity-80 hover:opacity-100"
            >
              ×
            </button>
          </div>
        ))}
      </div>

      {dialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => closeDialog(false)}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-describedby="feedback-confirm-message"
            className="w-full max-w-sm animate-fade-in rounded-xl border border-line bg-surface p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <p id="feedback-confirm-message" className="text-ink">
              {dialog.message}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                autoFocus
                onClick={() => closeDialog(false)}
                className="rounded-lg bg-surface-2 px-4 py-2 font-medium text-ink hover:bg-line"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => closeDialog(true)}
                className={`rounded-lg px-4 py-2 font-medium ${
                  dialog.destructive
                    ? 'bg-red-500 text-white hover:bg-red-600'
                    : 'bg-accent text-accent-ink hover:bg-accent-hover'
                }`}
              >
                {dialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </FeedbackContext.Provider>
  );
}
