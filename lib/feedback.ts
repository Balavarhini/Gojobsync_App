import { showAlert, hideAlert, AppAlertOptions, AlertType } from '../components/AppAlert';
import { showToast, AppToastOptions } from '../components/AppToast';

export { showAlert, hideAlert, showToast };
export type { AppAlertOptions, AppToastOptions, AlertType };

export function sanitizeUserMessage(raw?: string | null, fallback = 'Please try again in a moment.'): string {
  if (!raw) return fallback;
  const cleaned = String(raw).trim();
  if (!cleaned) return fallback;
  // Strip any technical prefixes, URLs, or status-code strings from user-visible copy
  if (
    /\[API\b/i.test(cleaned) ||
    /https?:\/\//i.test(cleaned) ||
    /^Request failed\s*\(\d+\)/i.test(cleaned) ||
    /^Upload failed\s*\(\d+\)/i.test(cleaned) ||
    /Network request failed|Failed to fetch|ECONNREFUSED|ETIMEDOUT/i.test(cleaned)
  ) {
    return fallback;
  }
  return cleaned;
}

export function isNetworkErr(err: unknown): boolean {
  const anyErr = err as { status?: number; message?: string } | null;
  if (!anyErr) return false;
  if (anyErr.status === 0) return true;
  const msg = String(anyErr.message || '');
  return /network error|internet connection|failed to fetch|network request failed|timeout|timed out|econnrefused/i.test(msg);
}

export function showRequestErrorAlert(
  err: unknown,
  opts: {
    title?: string;
    fallbackMessage?: string;
    onRetry?: () => void;
    secondaryText?: string;
    onSecondary?: () => void;
  } = {}
) {
  const anyErr = err as { status?: number; message?: string; code?: string } | null;
  const status = typeof anyErr?.status === 'number' ? anyErr.status : undefined;
  if (anyErr?.code === 'EMAIL_NOT_VERIFIED') return;

  if (isNetworkErr(err)) {
    showAlert({
      type: 'warning',
      title: "Can't connect",
      message: 'Please check your internet connection and try again.',
      primaryText: opts.onRetry ? 'Retry' : 'OK',
      onPrimary: opts.onRetry,
      secondaryText: opts.onRetry ? opts.secondaryText || 'Cancel' : undefined,
      onSecondary: opts.onSecondary,
    });
    return;
  }

  if (status !== undefined && status >= 500) {
    showAlert({
      type: 'error',
      title: 'Something went wrong',
      message: 'Please try again in a moment.',
      primaryText: opts.onRetry ? 'Retry' : 'OK',
      onPrimary: opts.onRetry,
      secondaryText: opts.onRetry ? 'Close' : undefined,
    });
    return;
  }

  showAlert({
    type: 'error',
    title: opts.title || 'Something went wrong',
    message: sanitizeUserMessage(anyErr?.message, opts.fallbackMessage || 'Please try again in a moment.'),
    primaryText: 'OK',
    secondaryText: opts.secondaryText,
    onSecondary: opts.onSecondary,
  });
}

