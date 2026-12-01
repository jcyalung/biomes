"use client";

import { useSyncExternalStore } from "react";

const STORAGE_KEY = "harmonies.player";

export const NAME_MAX = 20;

export interface PlayerState {
  name: string;
  lobbyCode: string | null;
}

const listeners = new Set<() => void>();

let snapshot: PlayerState | null = null;
let listening = false;

function emit() {
  listeners.forEach((listener) => listener());
}

function createDefaultName(): string {
  const number = 100 + Math.floor(Math.random() * 900);
  return `Player ${number}`;
}

function normalizeName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const name = value.trim();
  if (name.length < 1 || name.length > NAME_MAX) return null;
  return name;
}

function normalizeCode(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const code = value.trim().toUpperCase();
  return code.length === 4 ? code : null;
}

function remember(state: PlayerState) {
  snapshot = state;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage can be blocked; the in-memory snapshot still updates the header.
  }
}

function readFromStorage(): PlayerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlayerState>;
      const name = normalizeName(parsed.name) ?? createDefaultName();
      const lobbyCode = normalizeCode(parsed.lobbyCode);
      const state = { name, lobbyCode };
      if (parsed.name !== name || (parsed.lobbyCode ?? null) !== lobbyCode) remember(state);
      return state;
    }
  } catch {
    // Malformed JSON falls through to a fresh default.
  }
  const created = { name: createDefaultName(), lobbyCode: null };
  remember(created);
  return created;
}

function ensureStorageListener() {
  if (listening || typeof window === "undefined") return;
  listening = true;
  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY) return;
    snapshot = null;
    emit();
  });
}

export function subscribe(listener: () => void): () => void {
  ensureStorageListener();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Client snapshot. Cached so React can bail out when nothing changed. */
export function getSnapshot(): PlayerState | null {
  if (typeof window === "undefined") return null;
  ensureStorageListener();
  if (!snapshot) snapshot = readFromStorage();
  return snapshot;
}

/** Matches the server render so the header does not hydrate with a stored name. */
export function getServerSnapshot(): PlayerState | null {
  return null;
}

export function usePlayer(): PlayerState | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

function update(next: PlayerState) {
  remember(next);
  emit();
}

/** Trims and keeps names of 1–20 characters. Returns false when the name is rejected. */
export function setName(raw: string): boolean {
  const name = normalizeName(raw);
  if (!name) return false;
  const current = getSnapshot();
  update({ name, lobbyCode: current?.lobbyCode ?? null });
  return true;
}

export function leaveLobby(): void {
  const current = getSnapshot();
  update({ name: current?.name ?? createDefaultName(), lobbyCode: null });
}

/** For a future lobby screen. Nothing in the UI calls this yet. */
export function setLobbyCode(code: string | null): void {
  const current = getSnapshot();
  const name = current?.name ?? createDefaultName();
  if (code === null || code.trim() === "") {
    update({ name, lobbyCode: null });
    return;
  }
  const lobbyCode = normalizeCode(code);
  if (!lobbyCode) return;
  update({ name, lobbyCode });
}
