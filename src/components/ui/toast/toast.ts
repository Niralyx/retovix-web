import { createElement, type ReactNode } from 'react';
import { toast as sonner } from 'sonner';
import { ToastCard } from './ToastCard';

export type ToastType = 'success' | 'error' | 'warning' | 'info' | 'loading';

export interface ToastOptions {
  description?: string;
  action?: { label: string; onClick: () => void };
  /** Milliseconds. Infinity keeps it until dismissed. */
  duration?: number;
  icon?: ReactNode;
}

/** The open ones by what they say: an equal one is counted instead of stacked. */
const open = new Map<string, { id: string; count: number }>();
let next = 1;

const forget = (id: string) => {
  for (const [key, one] of open) if (one.id === id) open.delete(key);
};

// Important ones stay until the person has read them.
const defaultDuration = (type: ToastType, { duration, action }: ToastOptions) =>
  duration ?? (type === 'error' || type === 'loading' || action ? Infinity : 5000);

function show(type: ToastType, message: string, options: ToastOptions = {}, replaces?: string): string {
  const key = JSON.stringify([type, message, options.description]);
  const same = type === 'loading' ? undefined : open.get(key);
  if (replaces) forget(replaces);
  const id = replaces ?? same?.id ?? `toast-${next++}`;
  const count = replaces ? 1 : (same?.count ?? 0) + 1;
  const duration = defaultDuration(type, options);
  open.set(key, { id, count });
  const { description, action, icon } = options;
  sonner.custom(() => createElement(ToastCard, { type, message, description, action, icon, count, duration, onClose: () => toast.dismiss(id) }), {
    id, duration, onDismiss: () => forget(id), onAutoClose: () => forget(id),
  });
  return id;
}

/** Works anywhere, also outside React. */
export const toast = {
  success: (message: string, options?: ToastOptions) => show('success', message, options),
  error: (message: string, options?: ToastOptions) => show('error', message, options),
  warning: (message: string, options?: ToastOptions) => show('warning', message, options),
  info: (message: string, options?: ToastOptions) => show('info', message, options),
  loading: (message: string, options?: ToastOptions) => show('loading', message, options),
  /** One, or all without an id. */
  dismiss: (id?: string) => {
    if (id) forget(id);
    else open.clear();
    sonner.dismiss(id);
  },
  promise: async <T>(
    promise: Promise<T>,
    text: { loading: string; success: string | ((value: T) => string); error: string | ((error: unknown) => string) },
  ): Promise<T> => {
    const id = show('loading', text.loading);
    try {
      const value = await promise;
      show('success', typeof text.success === 'function' ? text.success(value) : text.success, {}, id);
      return value;
    } catch (error) {
      show('error', typeof text.error === 'function' ? text.error(error) : text.error, {}, id);
      throw error;
    }
  },
};
