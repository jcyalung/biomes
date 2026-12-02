"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import CardPreview from "@/components/CardPreview";
import Modal from "@/components/Modal";
import PlayerMap, { MAP_HEIGHT, MAP_WIDTH } from "@/components/PlayerMap";
import { CARDS, MAX_ACTIVE_CARDS, type AnimalCard } from "@/lib/cards";
import { HEXES, emptyBoard, type Board, type HexId } from "@/lib/board";
import { readLobby, turnLimitSeconds } from "@/lib/lobby";
import { usePlayer } from "@/lib/player";
import { scoreBoard, type CardProgress } from "@/lib/scoring";
import {
  dismissPersistentToast,
  pushPersistentToast,
  pushToast,
} from "@/lib/toasts";
import { TOKENS, type TokenType } from "@/lib/tokens";

const VIEWING_TOAST_KEY = "viewing-map";
const TURN_WARN_TOAST_KEY = "turn-time-warn";
const GAME_ANNOUNCE_KEY = "harmonies.gameAnnounce";

/** Demo nature tokens drawn for this turn (place up to three). */
const TURN_HAND: TokenType[] = ["tree", "mountain", "river"];

const mapVars = {
  "--map-w": MAP_WIDTH,
  "--map-h": MAP_HEIGHT,
} as CSSProperties;

const NO_CUBES = new Map<HexId, number>();

type PlayerId = 1 | 2 | 3 | 4;

function withTokens(placements: [HexId, TokenType[]][]): Board {
  const board = emptyBoard();
  for (const [id, stack] of placements) board[id] = stack;
  return board;
}

const BOARD_1 = withTokens([
  ["c2r2", ["trunk", "tree"]],
  ["c1r2", ["river"]],
  ["c3r2", ["river"]],
  ["c2r3", ["river"]],
  ["c0r1", ["field"]],
]);

const BOARD_2 = withTokens([
  ["c1r1", ["mountain", "mountain"]],
  ["c2r1", ["mountain"]],
  ["c2r2", ["mountain", "mountain", "mountain"]],
  ["c3r1", ["mountain"]],
]);

const BOARD_3 = withTokens([
  ["c2r2", ["field"]],
  ["c1r1", ["field"]],
  ["c2r1", ["field"]],
  ["c3r1", ["trunk", "building"]],
  ["c4r2", ["tree"]],
]);

const BOARD_4 = withTokens([
  ["c2r2", ["trunk", "trunk", "tree"]],
  ["c1r1", ["river"]],
  ["c2r1", ["river"]],
  ["c3r2", ["field"]],
  ["c4r2", ["field"]],
  ["c3r1", ["field"]],
]);

const CUBES: Record<PlayerId, ReadonlyMap<HexId, number>> = {
  1: new Map([["c2r2", 1]]),
  2: NO_CUBES,
  3: NO_CUBES,
  4: NO_CUBES,
};

const BOARDS: Record<PlayerId, Board> = {
  1: BOARD_1,
  2: BOARD_2,
  3: BOARD_3,
  4: BOARD_4,
};

/** Active animal cards per player (shown above the selected map). */
const ACTIVE_CARDS: Record<PlayerId, AnimalCard[]> = {
  1: [CARDS[0], CARDS[3], CARDS[5], CARDS[8]],
  2: [CARDS[6], CARDS[9], CARDS[11]],
  3: [CARDS[18], CARDS[24], CARDS[27]],
  4: [CARDS[12], CARDS[15], CARDS[21]],
};

/** Completed / inactive cards for the paginator beside the map. */
const INACTIVE_CARDS: Record<PlayerId, AnimalCard[]> = {
  1: [CARDS[2], CARDS[4], CARDS[10]],
  2: [CARDS[13], CARDS[16]],
  3: [],
  4: [CARDS[14], CARDS[22], CARDS[26], CARDS[28]],
};

const PLAYER_NAMES: Record<PlayerId, string> = {
  1: "Player 1",
  2: "Player 2",
  3: "Player 3",
  4: "Player 4",
};

function progressFor(cards: AnimalCard[], cubes: ReadonlyMap<HexId, number>): CardProgress[] {
  return cards.map((card) => ({
    cardId: card.id,
    cubes: [...cubes.values()].filter((id) => id === card.id).length,
  }));
}

const LOG_LINES = [
  "Round 1 — river placed beside the grove.",
  "Round 1 — mountains stacked three high.",
  "Round 1 — a field opened on the near edge.",
  "Round 2 — cube moved onto the Crocodile card.",
  "Round 2 — building finished on a trunk.",
  "Round 2 — the center supply shifted.",
  "Round 2 — trees grew over the river.",
  "Round 3 — scores checked around the table.",
];

const STARTER_CHAT = [
  { author: "Player 2", text: "That river links up nicely." },
  { author: "Player 3", text: "Saving the mountains for next round." },
  { author: "Player 1", text: "Cube is on the grove." },
];

/** Demo center-supply stacks (3 tokens per round-choice slot). */
const CENTER_SUPPLY: TokenType[][] = [
  ["mountain", "mountain", "tree"],
  ["river", "field", "trunk"],
  ["building", "building", "field"],
  ["tree", "trunk", "river"],
  ["field", "mountain", "building"],
];

/** Face-up animal cards offered this round. */
const AVAILABLE_CARDS: AnimalCard[] = [
  CARDS[1],
  CARDS[7],
  CARDS[12],
  CARDS[20],
  CARDS[25],
];

/** Five slots on a circle (mockup disc; Harmonies supply size). */
const SLOT_CENTERS: [number, number][] = Array.from({ length: 5 }, (_, i) => {
  const angle = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
  return [100 + 52 * Math.cos(angle), 100 + 52 * Math.sin(angle)];
});

const SLOT_RADIUS = 22;
const DISK_RADIUS = 8;
const TRIANGLE_OFFSETS: [number, number][] = [
  [0, -6.5],
  [-5.5, 3.8],
  [5.5, 3.8],
];

function formatTurnClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function emptyHexCount(board: Board): number {
  return HEXES.reduce((count, hex) => count + (board[hex.id].length === 0 ? 1 : 0), 0);
}

function Leaderboard({
  entries,
  turnSecondsLeft,
}: {
  entries: { id: PlayerId; name: string; score: number }[];
  turnSecondsLeft: number;
}) {
  return (
    <section className="h-zone h-accent-gold h-pv-leaderboard" aria-label="Leaderboard">
      <h2 className="h-section-title">Leaderboard</h2>
      <p className="h-turn-clock" aria-label="Turn time remaining">
        {formatTurnClock(turnSecondsLeft)}
      </p>
      <ol className="h-zone-scroll h-leaderboard">
        {entries.map((entry, index) => (
          <li key={entry.id}>
            <span className="h-leaderboard-rank">{index + 1}</span>
            <span className="h-leaderboard-name">{entry.name}</span>
            <b className="h-leaderboard-score">{entry.score}</b>
          </li>
        ))}
      </ol>
    </section>
  );
}

function countTokens(tokens: TokenType[]): { type: TokenType; count: number }[] {
  const counts = new Map<TokenType, number>();
  for (const token of tokens) counts.set(token, (counts.get(token) ?? 0) + 1);
  return [...counts.entries()].map(([type, count]) => ({ type, count }));
}

function RoundPanel({
  round,
  hand,
  placedThisTurn,
  isYourTurn,
  onPlaceToken,
  onEndTurn,
}: {
  round: number;
  hand: TokenType[];
  placedThisTurn: number;
  isYourTurn: boolean;
  onPlaceToken: () => void;
  onEndTurn: () => void;
}) {
  const remaining = hand.slice(placedThisTurn);
  const groups = countTokens(remaining);
  const tokensLeft = remaining.length;

  return (
    <section className="h-zone h-accent-gold h-pv-round" aria-label="Tokens to place / round">
      <h2 className="h-section-title">Tokens to place / round</h2>
      <div className="h-round-body h-round-body-stack">
        <div className="h-round-heading">
          <p className="h-round-value">{round}</p>
          <span className="h-round-left">
            {tokensLeft}/{hand.length} left
          </span>
        </div>
        {isYourTurn ? (
          <>
            <ul className="h-token-hand" aria-label="Tokens to place">
              {groups.length > 0 ? (
                groups.map(({ type, count }) => (
                  <li key={type} className="h-token-hand-item">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={TOKENS[type].image} alt="" width={48} height={31} />
                    <span className="h-token-hand-label">{TOKENS[type].label}</span>
                    <b className="h-token-hand-count">×{count}</b>
                  </li>
                ))
              ) : (
                <li className="small text-muted mb-0">All tokens placed.</li>
              )}
            </ul>
            <div className="h-round-actions">
              <button
                type="button"
                className="btn btn-outline-primary btn-sm"
                disabled={tokensLeft <= 0}
                onClick={onPlaceToken}
              >
                Place token
              </button>
              <button type="button" className="btn btn-success btn-sm" onClick={onEndTurn}>
                End turn
              </button>
            </div>
          </>
        ) : (
          <p className="h-round-waiting small text-muted mb-0">Waiting for the table…</p>
        )}
      </div>
    </section>
  );
}

function SupplyPanel({ onOpenCard }: { onOpenCard: (card: AnimalCard) => void }) {
  return (
    <section className="h-zone h-pv-supply" aria-label="Center supply">
      <div className="h-supply-row">
        <div className="h-supply-disc">
          <svg viewBox="0 0 200 200" role="img" aria-label="Nature-token supply">
            <circle cx="100" cy="100" r="92" fill="#8b5a2b" />
            <circle cx="100" cy="100" r="78" fill="#a66b35" />
            {SLOT_CENTERS.map(([cx, cy], index) => {
              const stack = CENTER_SUPPLY[index] ?? [];
              return (
                <g key={index}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={SLOT_RADIUS}
                    fill="#f3d5a3"
                    stroke="#6e4520"
                    strokeWidth="3"
                  />
                  {stack.map((token, layer) => {
                    const [dx, dy] = TRIANGLE_OFFSETS[layer] ?? [0, 0];
                    return (
                      <circle
                        key={`${token}-${layer}`}
                        cx={cx + dx}
                        cy={cy + dy}
                        r={DISK_RADIUS}
                        fill={TOKENS[token].color}
                      />
                    );
                  })}
                </g>
              );
            })}
          </svg>
        </div>
        <ul className="h-center-offer" aria-label="Available cards">
          {AVAILABLE_CARDS.map((card) => (
            <li key={card.id} className="h-center-offer-card">
              <button
                type="button"
                className="h-card-hit"
                onClick={() => onOpenCard(card)}
                aria-label={`Expand ${card.name}`}
              >
                <CardPreview card={card} width={100} />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function ActiveCardsRow({
  cards,
  progress,
  onOpenCard,
}: {
  cards: AnimalCard[];
  progress: CardProgress[];
  onOpenCard: (card: AnimalCard) => void;
}) {
  const byId = new Map(progress.map((p) => [p.cardId, p.cubes]));
  const slots = Array.from({ length: MAX_ACTIVE_CARDS }, (_, i) => cards[i] ?? null);

  return (
    <section className="h-pv-active" aria-label={`Active cards (${cards.length}/${MAX_ACTIVE_CARDS})`}>
      <ul className="h-active-cards">
        {slots.map((card, index) => (
          <li
            key={card?.id ?? `empty-${index}`}
            className={`h-active-card ${card ? "" : "is-empty"}`}
          >
            {card ? (
              <button
                type="button"
                className="h-card-hit"
                onClick={() => onOpenCard(card)}
                aria-label={`Expand ${card.name}`}
              >
                <CardPreview card={card} placed={byId.get(card.id) ?? 0} width={96} />
              </button>
            ) : (
              <span className="h-card-slot" aria-label={`Empty active card slot ${index + 1}`} />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function InactiveCardsPager({
  cards,
  onOpenCard,
}: {
  cards: AnimalCard[];
  onOpenCard: (card: AnimalCard) => void;
}) {
  const [index, setIndex] = useState(0);
  const safeIndex = cards.length === 0 ? 0 : ((index % cards.length) + cards.length) % cards.length;
  const card = cards[safeIndex];

  if (!card) return null;

  return (
    <section className="h-pv-inactive" aria-label="Inactive cards">
      <div className="h-inactive-card">
        <button
          type="button"
          className="h-card-hit"
          onClick={() => onOpenCard(card)}
          aria-label={`Expand ${card.name}`}
        >
          <CardPreview card={card} width={140} />
        </button>
      </div>
      {cards.length > 1 && (
        <div className="h-inactive-pager">
          <button
            type="button"
            className="h-inactive-nav"
            aria-label="Previous inactive card"
            onClick={() => setIndex((n) => n - 1)}
          >
            ‹
          </button>
          <span className="h-inactive-count">
            {safeIndex + 1}/{cards.length}
          </span>
          <button
            type="button"
            className="h-inactive-nav"
            aria-label="Next inactive card"
            onClick={() => setIndex((n) => n + 1)}
          >
            ›
          </button>
        </div>
      )}
    </section>
  );
}

function PlayerPicker({
  players,
  selected,
  onSelect,
}: {
  players: PlayerId[];
  selected: PlayerId;
  onSelect: (id: PlayerId) => void;
}) {
  return (
    <nav className="h-pv-players" aria-label="Player view">
      {players.map((id) => (
        <button
          key={id}
          type="button"
          className={`h-player-pick ${selected === id ? "is-selected" : ""}`}
          aria-pressed={selected === id}
          onClick={() => onSelect(id)}
        >
          {PLAYER_NAMES[id]}
        </button>
      ))}
    </nav>
  );
}

function LogChat({
  enableChat,
  enableGameLog,
}: {
  enableChat: boolean;
  enableGameLog: boolean;
}) {
  const [lines, setLines] = useState(STARTER_CHAT);
  const [draft, setDraft] = useState("");

  const send = (event: FormEvent) => {
    event.preventDefault();
    if (!enableChat) return;
    const text = draft.trim();
    if (!text) return;
    setLines((current) => [...current, { author: "You", text }]);
    setDraft("");
  };

  if (!enableChat && !enableGameLog) return null;

  return (
    <div className="h-pv-log">
      {enableGameLog && (
        <section className="h-zone h-accent-card" aria-label="Game log">
          <h2 className="h-section-title">Game log</h2>
          <ul className="h-zone-scroll h-feed">
            {LOG_LINES.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
      )}
      {enableChat && (
        <section className="h-zone h-accent-coral" aria-label="Text chat">
          <h2 className="h-section-title">Text chat</h2>
          <ul className="h-zone-scroll h-feed">
            {lines.map((line, index) => (
              <li key={`${line.author}-${index}`}>
                <b>{line.author}</b> {line.text}
              </li>
            ))}
          </ul>
          <form className="h-chat-form" onSubmit={send}>
            <input
              className="form-control"
              aria-label="Message"
              value={draft}
              placeholder="Message the table…"
              onChange={(event) => setDraft(event.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm">
              Send
            </button>
          </form>
        </section>
      )}
    </div>
  );
}

export default function PlayerTestPage() {
  const player = usePlayer();
  const lobby = useMemo(() => readLobby(), []);
  const [viewing, setViewing] = useState<PlayerId>(1);
  const [whoseTurn, setWhoseTurn] = useState<PlayerId>(1);
  const [round, setRound] = useState(1);
  const [placedThisTurn, setPlacedThisTurn] = useState(0);
  const [hand, setHand] = useState<TokenType[]>(TURN_HAND);
  const [expandedCard, setExpandedCard] = useState<AnimalCard | null>(null);
  const [endgame, setEndgame] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [turnSecondsLeft, setTurnSecondsLeft] = useState(() => turnLimitSeconds(lobby));
  const turnLimit = turnLimitSeconds(lobby);
  const warnedAt45 = useRef(false);
  const endgameAnnounced = useRef(false);
  const you = player?.name ?? "Player 1";
  const isYourTurn = whoseTurn === 1 && !gameOver;
  const enableChat = lobby?.enableChat ?? true;
  const enableGameLog = lobby?.enableGameLog ?? true;

  const players = ([1, 2, 3, 4] as const).map((id) => ({
    id,
    name: id === 1 ? you : PLAYER_NAMES[id],
    board: BOARDS[id],
    cubes: CUBES[id],
    active: ACTIVE_CARDS[id],
    inactive: INACTIVE_CARDS[id],
  }));

  const leaderboard = useMemo(() => {
    const entries = ([1, 2, 3, 4] as const).map((id) => {
      const progress = progressFor(ACTIVE_CARDS[id], CUBES[id]);
      return {
        id,
        name: id === 1 ? you : PLAYER_NAMES[id],
        score: scoreBoard(BOARDS[id], progress).total,
      };
    });
    return [...entries].sort((a, b) => b.score - a.score || a.id - b.id);
  }, [you]);

  const viewed = players.find((p) => p.id === viewing) ?? players[0];
  const progress = useMemo(
    () => progressFor(viewed.active, viewed.cubes),
    [viewed],
  );

  // Game start / endgame detection (prototype boards).
  useEffect(() => {
    let announce: string | null = null;
    try {
      announce = sessionStorage.getItem(GAME_ANNOUNCE_KEY);
      if (announce) sessionStorage.removeItem(GAME_ANNOUNCE_KEY);
    } catch {
      // ignore
    }
    if (announce === "start") {
      pushToast({
        message: "Game start — tokens and cards are out. Play begins clockwise.",
        kind: "success",
        durationMs: 5200,
      });
      const first = players.find((p) => p.id === whoseTurn);
      pushToast({
        message: `${first?.name ?? "A player"}'s turn.`,
        kind: "info",
        durationMs: 3800,
      });
    }

    for (const seat of players) {
      const empty = emptyHexCount(seat.board);
      if (empty >= 1 && empty <= 2 && !endgameAnnounced.current) {
        endgameAnnounced.current = true;
        setEndgame(true);
        pushToast({
          message: `Endgame — ${seat.name} has ${empty} empty space${empty === 1 ? "" : "s"} left. Everyone else gets one last turn.`,
          kind: "warn",
          durationMs: 7000,
        });
        break;
      }
    }
    // Prototype seats are fixed demo data.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persistent toast while viewing another player's map.
  useEffect(() => {
    if (viewing === 1) {
      dismissPersistentToast(VIEWING_TOAST_KEY);
      return;
    }
    const name = players.find((p) => p.id === viewing)?.name ?? `Player ${viewing}`;
    pushPersistentToast({
      key: VIEWING_TOAST_KEY,
      message: `Viewing ${name}'s map`,
      kind: "info",
    });
    return () => dismissPersistentToast(VIEWING_TOAST_KEY);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewing, you]);

  // Turn countdown + 45s remaining persistent warning.
  useEffect(() => {
    if (gameOver) return;
    warnedAt45.current = false;
    setTurnSecondsLeft(turnLimit);
    dismissPersistentToast(TURN_WARN_TOAST_KEY);

    const id = window.setInterval(() => {
      setTurnSecondsLeft((prev) => {
        const next = Math.max(0, prev - 1);
        if (next === 45 && !warnedAt45.current) {
          warnedAt45.current = true;
          pushPersistentToast({
            key: TURN_WARN_TOAST_KEY,
            message: "Turn time warning — 45 seconds left.",
            kind: "warn",
          });
        }
        if (next > 45) {
          warnedAt45.current = false;
          dismissPersistentToast(TURN_WARN_TOAST_KEY);
        }
        if (next === 0) dismissPersistentToast(TURN_WARN_TOAST_KEY);
        return next;
      });
    }, 1000);

    return () => {
      window.clearInterval(id);
      dismissPersistentToast(TURN_WARN_TOAST_KEY);
    };
  }, [whoseTurn, turnLimit, gameOver]);

  const placeToken = () => {
    if (!isYourTurn || placedThisTurn >= hand.length) return;
    setPlacedThisTurn((n) => n + 1);
  };

  const endTurn = () => {
    if (gameOver) return;
    dismissPersistentToast(TURN_WARN_TOAST_KEY);
    const order = players.map((p) => p.id);
    const index = order.indexOf(whoseTurn);
    const nextId = order[(index + 1) % order.length] ?? 1;
    const nextName = players.find((p) => p.id === nextId)?.name ?? `Player ${nextId}`;

    setPlacedThisTurn(0);
    setHand(TURN_HAND);
    setWhoseTurn(nextId);
    if (nextId === 1) setRound((n) => n + 1);

    // Demo endgame wrap-up: after endgame is flagged, finishing a full seat cycle ends the game.
    if (endgame && nextId === 1) {
      setGameOver(true);
      const winner = leaderboard[0];
      pushToast({
        message: `Game over — ${winner?.name ?? "someone"} wins with ${winner?.score ?? 0} points.`,
        kind: "success",
        durationMs: 8000,
      });
      return;
    }

    pushToast({ message: `${nextName}'s turn.`, kind: "info", durationMs: 3600 });
  };

  return (
    <main className="h-screen h-player-test" style={mapVars}>
      <div className="h-player-test-bar">
        <h1 className="h-section-title h-page-heading">Player view</h1>
      </div>
      <div className="h-player-view">
        <Leaderboard entries={leaderboard} turnSecondsLeft={turnSecondsLeft} />
        <SupplyPanel onOpenCard={setExpandedCard} />
        <RoundPanel
          round={round}
          hand={hand}
          placedThisTurn={placedThisTurn}
          isYourTurn={isYourTurn}
          onPlaceToken={placeToken}
          onEndTurn={endTurn}
        />
        <LogChat enableChat={enableChat} enableGameLog={enableGameLog} />
        <div className="h-pv-stage">
          <ActiveCardsRow cards={viewed.active} progress={progress} onOpenCard={setExpandedCard} />
          <div className="h-pv-board-row">
            <div
              className={`h-pv-board-cluster${viewed.inactive.length > 0 ? " has-inactive" : ""}`}
            >
              {/* Mirror inactive width so the map stays centered under active cards. */}
              {viewed.inactive.length > 0 && (
                <div className="h-pv-inactive-spacer" aria-hidden="true" />
              )}
              <section className="h-pv-map" aria-label={`${viewed.name} map`}>
                <div className="h-pv-map-frame">
                  <PlayerMap
                    board={viewed.board}
                    cubes={viewed.cubes}
                    removeMode={false}
                    canPlaceAt={null}
                    onPlace={() => {}}
                    onRemove={() => {}}
                  />
                </div>
              </section>
              {viewed.inactive.length > 0 && (
                <InactiveCardsPager key={viewed.id} cards={viewed.inactive} onOpenCard={setExpandedCard} />
              )}
            </div>
          </div>
        </div>
        <PlayerPicker
          players={players.map((p) => p.id)}
          selected={viewing}
          onSelect={setViewing}
        />
      </div>
      <Modal
        open={expandedCard !== null}
        title={expandedCard?.name ?? "Card"}
        onClose={() => setExpandedCard(null)}
      >
        {expandedCard && (
          <div className="h-card-popout">
            <CardPreview
              card={expandedCard}
              placed={
                viewed.active.some((c) => c.id === expandedCard.id)
                  ? (progress.find((p) => p.cardId === expandedCard.id)?.cubes ?? 0)
                  : 0
              }
              width={320}
            />
          </div>
        )}
      </Modal>
    </main>
  );
}
