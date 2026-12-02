"use client";

import { useSyncExternalStore } from "react";

export type ToastKind = "info" | "success" | "warn" | "danger";

export interface Toast {
  id: string;
  message: string;
  kind: ToastKind;
  /** Persistent toasts stay until dismissed or cleared by key. */
  persistent: boolean;
  /** Stable identity for persistent toasts (replace / dismiss by key). */
  key?: string;
}

type Listener = () => void;

const listeners = new Set<Listener>();
let toasts: Toast[] = [];
let seq = 0;
const timers = new Map<string, ReturnType<typeof setTimeout>>();

function emit() {
  listeners.forEach((listener) => listener());
}

function nextId(): string {
  seq += 1;
  return `toast-${seq}`;
}

function setToasts(next: Toast[]) {
  toasts = next;
  emit();
}

export function subscribeToasts(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getToastsSnapshot(): Toast[] {
  return toasts;
}

export function getToastsServerSnapshot(): Toast[] {
  return [];
}

export function useToasts(): Toast[] {
  return useSyncExternalStore(subscribeToasts, getToastsSnapshot, getToastsServerSnapshot);
}

export function dismissToast(id: string): void {
  const timer = timers.get(id);
  if (timer) {
    clearTimeout(timer);
    timers.delete(id);
  }
  setToasts(toasts.filter((toast) => toast.id !== id));
}

/** Remove a persistent toast by its stable key. */
export function dismissPersistentToast(key: string): void {
  const match = toasts.find((toast) => toast.persistent && toast.key === key);
  if (match) dismissToast(match.id);
}

export function clearToasts(): void {
  for (const timer of timers.values()) clearTimeout(timer);
  timers.clear();
  setToasts([]);
}

interface PushOptions {
  message: string;
  kind?: ToastKind;
  /** Auto-dismiss delay in ms. Ignored for persistent toasts. Default 4200. */
  durationMs?: number;
}

/** Transient toast — auto-dismisses. */
export function pushToast({ message, kind = "info", durationMs = 4200 }: PushOptions): string {
  const id = nextId();
  const toast: Toast = { id, message, kind, persistent: false };
  setToasts([...toasts, toast]);
  if (durationMs > 0 && typeof window !== "undefined") {
    const timer = setTimeout(() => dismissToast(id), durationMs);
    timers.set(id, timer);
  }
  return id;
}

interface PersistentOptions {
  key: string;
  message: string;
  kind?: ToastKind;
}

/**
 * Persistent toast. Replaces any existing toast with the same key.
 * Stays until `dismissPersistentToast(key)` or manual dismiss.
 */
export function pushPersistentToast({ key, message, kind = "warn" }: PersistentOptions): string {
  const without = toasts.filter((toast) => !(toast.persistent && toast.key === key));
  const id = nextId();
  setToasts([...without, { id, message, kind, persistent: true, key }]);
  return id;
}
