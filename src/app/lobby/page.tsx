"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  clearLobbySession,
  generateLobbyCode,
  normalizeLobbyCode,
  readLobby,
  writeLobby,
  type LobbySettings,
} from "@/lib/lobby";
import { setLobbyCode, usePlayer } from "@/lib/player";
import { pushToast } from "@/lib/toasts";

type Mode = "create" | "join" | "room";

const DEMO_NAMES = ["River Fox", "Oak Finch", "Sand Crane"];

export default function LobbyPage() {
  const router = useRouter();
  const player = usePlayer();
  const you = player?.name ?? "Player";

  const [mode, setMode] = useState<Mode>("create");
  const [lobby, setLobby] = useState<LobbySettings | null>(null);

  const [enableChat, setEnableChat] = useState(true);
  const [enableGameLog, setEnableGameLog] = useState(true);
  const [turnMinutes, setTurnMinutes] = useState<1 | 2 | 3 | 4>(1);
  const [maxPlayers, setMaxPlayers] = useState<2 | 3 | 4>(4);
  const [joinCode, setJoinCode] = useState("");
  const [joinError, setJoinError] = useState<string | null>(null);

  useEffect(() => {
    const existing = readLobby();
    if (existing) {
      setLobby(existing);
      setMode("room");
      setLobbyCode(existing.code);
    }
  }, []);

  const canStart = (lobby?.players.length ?? 0) >= 2;
  const seatsLeft = lobby ? lobby.maxPlayers - lobby.players.length : 0;

  const settingsSummary = useMemo(() => {
    if (!lobby) return null;
    return [
      lobby.enableChat ? "Chat on" : "Chat off",
      lobby.enableGameLog ? "Game log on" : "Game log off",
      `${lobby.turnMinutes} min turns`,
      `${lobby.maxPlayers} seats`,
    ].join(" · ");
  }, [lobby]);

  const createLobby = () => {
    const code = generateLobbyCode();
    const next: LobbySettings = {
      code,
      enableChat,
      enableGameLog,
      turnMinutes,
      maxPlayers,
      hostName: you,
      players: [you],
      createdAt: Date.now(),
    };
    writeLobby(next);
    setLobbyCode(code);
    setLobby(next);
    setMode("room");
    pushToast({ message: `Lobby ${code} created.`, kind: "success" });
  };

  const joinLobby = () => {
    const code = normalizeLobbyCode(joinCode);
    if (!code) {
      setJoinError("Enter a 4-character lobby code.");
      return;
    }
    setJoinError(null);
    // Client-only prototype: joining recreates a room shell for this browser.
    const next: LobbySettings = {
      code,
      enableChat: true,
      enableGameLog: true,
      turnMinutes: 1,
      maxPlayers: 4,
      hostName: you,
      players: [you],
      createdAt: Date.now(),
    };
    writeLobby(next);
    setLobbyCode(code);
    setLobby(next);
    setMode("room");
    pushToast({ message: `Joined lobby ${code}.`, kind: "success" });
  };

  const addDemoPlayer = () => {
    if (!lobby || seatsLeft <= 0) return;
    const used = new Set(lobby.players);
    const name = DEMO_NAMES.find((n) => !used.has(n)) ?? `Guest ${lobby.players.length + 1}`;
    const next = { ...lobby, players: [...lobby.players, name] };
    writeLobby(next);
    setLobby(next);
    pushToast({ message: `${name} joined the lobby.`, kind: "info" });
  };

  const leaveRoom = () => {
    clearLobbySession();
    setLobbyCode(null);
    setLobby(null);
    setMode("create");
  };

  const startGame = () => {
    if (!lobby || !canStart) return;
    writeLobby(lobby);
    try {
      sessionStorage.setItem("harmonies.gameAnnounce", "start");
    } catch {
      // ignore
    }
    router.push("/player-test");
  };

  return (
    <main className="h-screen h-lobby-page">
      <div className="h-lobby-shell">
        <header className="h-lobby-header">
          <h1 className="h-section-title h-page-heading">Lobby</h1>
          {mode !== "room" && (
            <div className="h-lobby-tabs" role="tablist" aria-label="Lobby mode">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "create"}
                className={`h-lobby-tab${mode === "create" ? " is-selected" : ""}`}
                onClick={() => setMode("create")}
              >
                Create
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "join"}
                className={`h-lobby-tab${mode === "join" ? " is-selected" : ""}`}
                onClick={() => setMode("join")}
              >
                Join
              </button>
            </div>
          )}
        </header>

        {mode === "create" && (
          <section className="h-zone h-accent-teal h-lobby-card" aria-label="Create lobby">
            <h2 className="h-section-title">Create a lobby</h2>
            <p className="h-lobby-lead">
              Pick table rules, then share a 4-character code. You can start once at least two players
              are seated.
            </p>

            <label className="h-lobby-check">
              <input
                type="checkbox"
                checked={enableChat}
                onChange={(e) => setEnableChat(e.target.checked)}
              />
              <span>Enable chat</span>
            </label>
            <label className="h-lobby-check">
              <input
                type="checkbox"
                checked={enableGameLog}
                onChange={(e) => setEnableGameLog(e.target.checked)}
              />
              <span>Enable game log</span>
            </label>

            <fieldset className="h-lobby-fieldset">
              <legend>Turn time limit</legend>
              <div className="h-lobby-segment">
                {([1, 2, 3, 4] as const).map((minutes) => (
                  <button
                    key={minutes}
                    type="button"
                    className={`h-lobby-chip-btn${turnMinutes === minutes ? " is-selected" : ""}`}
                    aria-pressed={turnMinutes === minutes}
                    onClick={() => setTurnMinutes(minutes)}
                  >
                    {minutes} min
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="h-lobby-fieldset">
              <legend>Number of players</legend>
              <div className="h-lobby-segment">
                {([2, 3, 4] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={`h-lobby-chip-btn${maxPlayers === n ? " is-selected" : ""}`}
                    aria-pressed={maxPlayers === n}
                    onClick={() => setMaxPlayers(n)}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="h-lobby-actions">
              <button type="button" className="btn btn-primary" onClick={createLobby}>
                Create lobby
              </button>
              <Link href="/" className="btn btn-outline-primary">
                Back home
              </Link>
            </div>
          </section>
        )}

        {mode === "join" && (
          <section className="h-zone h-accent-gold h-lobby-card" aria-label="Join lobby">
            <h2 className="h-section-title">Join a lobby</h2>
            <p className="h-lobby-lead">Enter the 4-character code from the host.</p>
            <label className="form-label fw-bold" htmlFor="lobby-code">
              Lobby code
            </label>
            <input
              id="lobby-code"
              className="form-control h-lobby-code-input"
              value={joinCode}
              maxLength={4}
              placeholder="AB12"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => {
                setJoinCode(e.target.value.toUpperCase());
                setJoinError(null);
              }}
            />
            {joinError && <div className="h-field-error">{joinError}</div>}
            <div className="h-lobby-actions">
              <button type="button" className="btn btn-primary" onClick={joinLobby}>
                Join lobby
              </button>
              <Link href="/" className="btn btn-outline-primary">
                Back home
              </Link>
            </div>
          </section>
        )}

        {mode === "room" && lobby && (
          <section className="h-zone h-accent-teal h-lobby-card" aria-label="Lobby room">
            <h2 className="h-section-title">Lobby {lobby.code}</h2>
            <p className="h-lobby-code-display" aria-label="Lobby code">
              {lobby.code}
            </p>
            {settingsSummary && <p className="h-lobby-lead">{settingsSummary}</p>}

            <h3 className="h-lobby-subhead">
              Players ({lobby.players.length}/{lobby.maxPlayers})
            </h3>
            <ol className="h-lobby-players">
              {lobby.players.map((name, index) => (
                <li key={`${name}-${index}`}>
                  <span className="h-lobby-seat">{index + 1}</span>
                  <span>{name}</span>
                  {index === 0 && <span className="h-lobby-host">Host</span>}
                </li>
              ))}
            </ol>

            <div className="h-lobby-actions">
              <button
                type="button"
                className="btn btn-outline-primary"
                disabled={seatsLeft <= 0}
                onClick={addDemoPlayer}
              >
                Add demo player
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!canStart}
                onClick={startGame}
              >
                Start game
              </button>
              <button type="button" className="btn h-btn-coral" onClick={leaveRoom}>
                Leave lobby
              </button>
            </div>
            {!canStart && (
              <p className="h-lobby-hint">Need at least 2 players before the game can start.</p>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
