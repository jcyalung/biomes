"use client";

import Link from "next/link";
import { useState } from "react";
import Modal from "@/components/Modal";
import RulesDialog from "@/components/RulesDialog";
import { leaveLobby, NAME_MAX, setName, usePlayer } from "@/lib/player";

export default function SiteHeader() {
  const player = usePlayer();
  const [nameOpen, setNameOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);

  const name = player?.name ?? "…";
  const initial = player ? player.name.trim().charAt(0).toUpperCase() : "·";
  const lobby = player?.lobbyCode ?? null;

  const openName = () => {
    setDraft(player?.name ?? "");
    setNameError(null);
    setNameOpen(true);
  };

  const saveName = () => {
    if (!setName(draft)) {
      setNameError(`Enter 1–${NAME_MAX} characters.`);
      return;
    }
    setNameOpen(false);
  };

  return (
    <header className="h-header">
      <Link href="/" className="h-ribbon h-ribbon-sm">
        Biomes
      </Link>
      {lobby && <span className="h-lobby-pill">Lobby {lobby}</span>}
      <div className="h-header-actions">
        <div className="h-player-chip">
          <span className="h-avatar" aria-hidden="true">
            {initial}
          </span>
          <span className="h-player-name">{name}</span>
          <button type="button" className="btn btn-sm h-btn-quiet" onClick={openName}>
            Change
          </button>
        </div>
        <button type="button" className="btn btn-sm h-btn-quiet" onClick={() => setRulesOpen(true)}>
          Rules
        </button>
        {lobby && (
          <button type="button" className="btn btn-sm h-btn-coral" onClick={() => setLeaveOpen(true)}>
            Leave lobby
          </button>
        )}
      </div>

      <Modal
        open={nameOpen}
        title="Change name"
        onClose={() => setNameOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-outline-primary" onClick={() => setNameOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="change-name" className="btn btn-primary">
              Save
            </button>
          </>
        }
      >
        <form
          id="change-name"
          onSubmit={(event) => {
            event.preventDefault();
            saveName();
          }}
        >
          <label htmlFor="player-name" className="form-label fw-bold">
            Display name
          </label>
          <input
            id="player-name"
            className="form-control"
            value={draft}
            maxLength={NAME_MAX}
            autoFocus
            autoComplete="nickname"
            onChange={(event) => {
              setDraft(event.target.value);
              setNameError(null);
            }}
          />
          <div className="d-flex justify-content-between">
            <div className="form-text">1–{NAME_MAX} characters.</div>
            <div className="form-text">
              {draft.trim().length}/{NAME_MAX}
            </div>
          </div>
          {nameError && <div className="h-field-error">{nameError}</div>}
        </form>
      </Modal>

      <RulesDialog open={rulesOpen} onClose={() => setRulesOpen(false)} />

      <Modal
        open={leaveOpen}
        title="Leave lobby"
        onClose={() => setLeaveOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-outline-primary" onClick={() => setLeaveOpen(false)}>
              Stay
            </button>
            <button
              type="button"
              className="btn h-btn-coral"
              onClick={() => {
                leaveLobby();
                setLeaveOpen(false);
              }}
            >
              Leave lobby
            </button>
          </>
        }
      >
        <p className="mb-0">
          Leave lobby {lobby}? This clears the code from this browser.
        </p>
      </Modal>
    </header>
  );
}
