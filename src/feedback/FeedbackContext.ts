import { createContext, useContext } from 'react';

export type ToastKind = 'success' | 'error' | 'info';

export interface ConfirmOptions {
  confirmLabel?: string;
  destructive?: boolean;
}

export interface FeedbackApi {
  /** Shows a temporary message at the top of the screen. */
  toast: (message: string, kind?: ToastKind) => void;
  /** Shows a confirmation dialog. Resolves to true if the user confirms. */
  confirm: (message: string, options?: ConfirmOptions) => Promise<boolean>;
}

export const FeedbackContext = createContext<FeedbackApi | null>(null);

export function useFeedback(): FeedbackApi {
  const ctx = useContext(FeedbackContext);
  if (!ctx) {
    throw new Error('useFeedback must be used inside <FeedbackProvider>');
  }
  return ctx;
}
