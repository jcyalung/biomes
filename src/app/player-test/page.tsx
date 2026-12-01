"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type Ref,
} from "react";
import CardPreview from "@/components/CardPreview";
import PlayerMap, { MAP_HEIGHT, MAP_WIDTH } from "@/components/PlayerMap";
import { CARDS, MAX_ACTIVE_CARDS, type AnimalCard } from "@/lib/cards";
import { emptyBoard, type Board, type HexId } from "@/lib/board";
import { usePlayer } from "@/lib/player";
import { scoreBoard, type CardProgress } from "@/lib/scoring";
import { TOKENS, type TokenType } from "@/lib/tokens";

/** Same per-turn token budget as map-test / Harmonies rules. */
const TOKENS_PER_TURN = 3;

const mapVars = {
  "--map-w": MAP_WIDTH,
  "--map-h": MAP_HEIGHT,
} as CSSProperties;

const NO_CUBES = new Map<HexId, number>();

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

const CUBES_1 = new Map<HexId, number>([["c2r2", 1]]);

/** Sample animal cards. Local player's active cards live in the bottom-right panel. */
const SEAT_CARDS: Record<1 | 2 | 3 | 4, AnimalCard[]> = {
  1: [CARDS[0], CARDS[3], CARDS[5], CARDS[8]],
  2: [CARDS[6], CARDS[9], CARDS[11]],
  3: [CARDS[18], CARDS[24], CARDS[27]],
  4: [CARDS[12], CARDS[15], CARDS[21]],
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

type Count = 1 | 2 | 3 | 4;
type Place = "bottom" | "top" | "left" | "right";

/** Card display size as a fraction of the player map width. */
const CARD_FROM_MAP = 0.6;

function Seat({
  name,
  local = false,
  board,
  cubes,
  place,
  cards = [],
  stackRef,
}: {
  name: string;
  local?: boolean;
  board: Board;
  cubes: ReadonlyMap<HexId, number>;
  place: Place;
  /** Opponent seats keep cards to the right of the board; the local seat uses Active cards. */
  cards?: AnimalCard[];
  stackRef?: Ref<HTMLDivElement>;
}) {
  return (
    <section className={`h-seat is-${place} ${local ? "is-local" : "is-opponent"}`} aria-label={name}>
      <div className="h-seat-rot">
        <div className="h-seat-stack" ref={stackRef}>
          <div className="h-seat-board">
            <PlayerMap
              board={board}
              cubes={cubes}
              removeMode={false}
              canPlaceAt={null}
              onPlace={() => {}}
              onRemove={() => {}}
            />
          </div>
          <p className="h-seat-name">
            <span className="h-seat-name-text" title={name}>
              {name}
            </span>
            {local && <span className="h-you">You</span>}
          </p>
          {cards.length > 0 && (
            <div className="h-seat-cards" aria-label={`${name} cards`}>
              {cards.map((card) => (
                <div key={card.id} className="h-seat-card">
                  <CardPreview card={card} width={120} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function RoundPanel({
  round,
  tokensLeft,
  tokensPerTurn,
  score,
  isYourTurn,
  onPlaceToken,
  onEndTurn,
}: {
  round: number;
  tokensLeft: number;
  tokensPerTurn: number;
  score: number;
  isYourTurn: boolean;
  onPlaceToken: () => void;
  onEndTurn: () => void;
}) {
  return (
    <section className="h-zone h-accent-gold h-zone-round" aria-label="Round">
      <h2 className="h-section-title">Round</h2>
      <div className="h-round-body">
        <p className="h-round-value">{round}</p>
        {isYourTurn ? (
          <div className="h-round-stats">
            <div className="h-round-stat">
              <span>Tokens to place</span>
              <b>
                {tokensLeft}/{tokensPerTurn}
              </b>
            </div>
            <div className="h-round-stat">
              <span>Score</span>
              <b>{score}</b>
            </div>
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
          </div>
        ) : (
          <p className="h-round-waiting small text-muted mb-0">Waiting for the table…</p>
        )}
      </div>
    </section>
  );
}

function ActiveCardsPanel({
  cards,
  progress,
  cardSize,
}: {
  cards: AnimalCard[];
  progress: CardProgress[];
  /** Target pixel width matching 60% of the local player map (capped by the 2×2 cell). */
  cardSize: number;
}) {
  const byId = new Map(progress.map((p) => [p.cardId, p.cubes]));
  return (
    <section className="h-zone h-accent-card h-zone-cards" aria-label="Active cards">
      <h2 className="h-section-title">
        Active cards ({cards.length}/{MAX_ACTIVE_CARDS})
      </h2>
      {cards.length > 0 ? (
        <ul
          className="h-active-cards"
          style={{ "--seat-card-size": `${cardSize}px` } as CSSProperties}
        >
          {cards.map((card) => {
            const cubes = byId.get(card.id) ?? 0;
            return (
              <li key={card.id} className="h-active-card">
                <CardPreview card={card} placed={cubes} width={cardSize} />
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="small text-muted mb-0">Take a card to place its cubes.</p>
      )}
    </section>
  );
}

/** Demo center-supply stacks (3 tokens per round-choice slot). */
const CENTER_SUPPLY: TokenType[][] = [
  ["mountain", "mountain", "tree"],
  ["river", "field", "trunk"],
  ["building", "building", "field"],
  ["tree", "trunk", "river"],
  ["field", "mountain", "building"],
];

/** Face-up animal cards offered this round (not the same as seat active cards). */
const AVAILABLE_CARDS: AnimalCard[] = [
  CARDS[1],
  CARDS[7],
  CARDS[12],
  CARDS[20],
  CARDS[25],
];

/** Regular pointy-top pentagon: center (100, 97.6), radius 48. */
const SLOT_CENTERS: [number, number][] = [
  [100, 49.6],
  [145.7, 82.8],
  [128.2, 136.4],
  [71.8, 136.4],
  [54.3, 82.8],
];

const SLOT_RADIUS = 24;
const DISK_RADIUS = 9;
/** Pointy-top equilateral offsets from the slot center (fits 3 disks in r=24). */
const TRIANGLE_OFFSETS: [number, number][] = [
  [0, -7.5],
  [-6.5, 4.3],
  [6.5, 4.3],
];

function CenterPanel() {
  const split = Math.ceil(AVAILABLE_CARDS.length / 2);
  const leftCards = AVAILABLE_CARDS.slice(0, split);
  const rightCards = AVAILABLE_CARDS.slice(split);

  return (
    <section className="h-zone h-zone-center" aria-label="Center panel">
      <div className="h-center-body">
        <ul className="h-center-offer is-left" aria-label="Available cards, left">
          {leftCards.map((card) => (
            <li key={card.id} className="h-center-offer-card">
              <CardPreview card={card} width={72} />
            </li>
          ))}
        </ul>
        <div className="h-center-fit">
          <svg viewBox="0 0 200 186" role="img" aria-label="Five nature-token spaces">
            <polygon
              points="100,8 184,68 156,172 44,172 16,68"
              fill="var(--h-cream)"
              stroke="var(--h-teal-dark)"
              strokeWidth="6"
              strokeLinejoin="round"
            />
            {SLOT_CENTERS.map(([cx, cy], index) => {
              const stack = CENTER_SUPPLY[index] ?? [];
              return (
                <g key={index}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={SLOT_RADIUS}
                    fill="#fff"
                    stroke="var(--h-teal)"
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
        <ul className="h-center-offer is-right" aria-label="Available cards, right">
          {rightCards.map((card) => (
            <li key={card.id} className="h-center-offer-card">
              <CardPreview card={card} width={72} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function TextChat() {
  const [lines, setLines] = useState(STARTER_CHAT);
  const [draft, setDraft] = useState("");

  const send = (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setLines((current) => [...current, { author: "You", text }]);
    setDraft("");
  };

  return (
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
  );
}

export default function PlayerTestPage() {
  const player = usePlayer();
  const [count, setCount] = useState<Count>(1);
  const [round, setRound] = useState(2);
  /** Demo mid-turn: one of three tokens already placed. */
  const [placedThisTurn, setPlacedThisTurn] = useState(1);
  const [cardSize, setCardSize] = useState(120);
  const localStackRef = useRef<HTMLDivElement>(null);
  const you = player?.name ?? "Player 1";
  const isYourTurn = true;

  const activeCards = SEAT_CARDS[1];
  const progress = useMemo(() => progressFor(activeCards, CUBES_1), [activeCards]);
  const score = useMemo(() => scoreBoard(BOARD_1, progress).total, [progress]);
  const tokensLeft = TOKENS_PER_TURN - placedThisTurn;

  useEffect(() => {
    const el = localStackRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const sync = () => setCardSize(Math.max(48, Math.round(el.clientWidth * CARD_FROM_MAP)));
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, [count]);

  const placeToken = () => {
    if (placedThisTurn >= TOKENS_PER_TURN) return;
    setPlacedThisTurn((n) => n + 1);
  };

  const endTurn = () => {
    setPlacedThisTurn(0);
    setRound((n) => n + 1);
  };

  return (
    <main
      className="h-screen h-player-test"
      style={{ ...mapVars, "--seat-card-size": `${cardSize}px` } as CSSProperties}
    >
      <div className="h-player-test-bar">
        <h1 className="h-section-title h-page-heading">Seating</h1>
        <div className="btn-group" role="group" aria-label="Number of players">
          {([1, 2, 3, 4] as const).map((n) => (
            <button
              key={n}
              type="button"
              className={`btn ${count === n ? "btn-primary" : "btn-outline-primary"}`}
              aria-pressed={count === n}
              onClick={() => setCount(n)}
            >
              {n} {n === 1 ? "player" : "players"}
            </button>
          ))}
        </div>
      </div>
      <div className={`h-table h-table-${count}`}>
        <section className="h-zone h-accent-gold h-zone-turn" aria-label="Who's turn">
          <h2 className="h-section-title">Who&apos;s turn</h2>
          <p className="h-turn-name">{you}</p>
        </section>
        {count === 2 && (
          <Seat
            name="Player 2"
            board={BOARD_2}
            cubes={NO_CUBES}
            place="top"
            cards={SEAT_CARDS[2]}
          />
        )}
        {count === 4 && (
          <Seat
            name="Player 3"
            board={BOARD_3}
            cubes={NO_CUBES}
            place="top"
            cards={SEAT_CARDS[3]}
          />
        )}
        <RoundPanel
          round={round}
          tokensLeft={tokensLeft}
          tokensPerTurn={TOKENS_PER_TURN}
          score={score}
          isYourTurn={isYourTurn}
          onPlaceToken={placeToken}
          onEndTurn={endTurn}
        />

        {(count === 3 || count === 4) && (
          <Seat
            name="Player 2"
            board={BOARD_2}
            cubes={NO_CUBES}
            place="left"
            cards={SEAT_CARDS[2]}
          />
        )}
        <CenterPanel />
        {count === 3 && (
          <Seat
            name="Player 3"
            board={BOARD_3}
            cubes={NO_CUBES}
            place="right"
            cards={SEAT_CARDS[3]}
          />
        )}
        {count === 4 && (
          <Seat
            name="Player 4"
            board={BOARD_4}
            cubes={NO_CUBES}
            place="right"
            cards={SEAT_CARDS[4]}
          />
        )}

        <div className="h-log-stack">
          <section className="h-zone h-accent-card" aria-label="Game log">
            <h2 className="h-section-title">Game log</h2>
            <ul className="h-zone-scroll h-feed">
              {LOG_LINES.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
          <TextChat />
        </div>
        <Seat
          name={you}
          local
          board={BOARD_1}
          cubes={CUBES_1}
          place="bottom"
          stackRef={localStackRef}
        />
        <ActiveCardsPanel cards={activeCards} progress={progress} cardSize={cardSize} />
      </div>
    </main>
  );
}
