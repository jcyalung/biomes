"use client";

/** Lobby settings chosen at creation (see src/lobby.md). */
export interface LobbySettings {
  code: string;
  enableChat: boolean;
  enableGameLog: boolean;
  /** Turn time limit in minutes (1–4). */
  turnMinutes: 1 | 2 | 3 | 4;
  /** Seat cap (2–4). */
  maxPlayers: 2 | 3 | 4;
  hostName: string;
  /** Display names currently in the lobby (host first). */
  players: string[];
  createdAt: number;
}

const STORAGE_KEY = "harmonies.lobby";
const CHARSET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateLobbyCode(): string {
  let code = "";
  for (let i = 0; i < 4; i += 1) {
    code += CHARSET[Math.floor(Math.random() * CHARSET.length)]!;
  }
  return code;
}

export function normalizeLobbyCode(value: string): string | null {
  const code = value.trim().toUpperCase();
  return /^[A-Z0-9]{4}$/.test(code) ? code : null;
}

export function readLobby(): LobbySettings | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LobbySettings;
    if (!parsed?.code || !Array.isArray(parsed.players)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeLobby(settings: LobbySettings): void {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

export function clearLobbySession(): void {
  sessionStorage.removeItem(STORAGE_KEY);
}

export function turnLimitSeconds(settings: LobbySettings | null): number {
  return (settings?.turnMinutes ?? 1) * 60;
}
