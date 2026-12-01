"use client";

import { useState, type CSSProperties, type FormEvent } from "react";
import CardPreview from "@/components/CardPreview";
import PlayerMap, { MAP_HEIGHT, MAP_WIDTH } from "@/components/PlayerMap";
import { CARDS, type AnimalCard } from "@/lib/cards";
import { emptyBoard, type Board, type HexId } from "@/lib/board";
import { usePlayer } from "@/lib/player";
import { TOKENS, type TokenType } from "@/lib/tokens";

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

const CUBES_1 = new Map<HexId, number>([["c2r2", 1]]);

/** Two sample animal cards per seat, drawn above that player's board. */
const SEAT_CARDS: Record<1 | 2 | 3, AnimalCard[]> = {
  1: [CARDS[0], CARDS[3]],
  2: [CARDS[6], CARDS[9]],
  3: [CARDS[18], CARDS[24]],
};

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

type Count = 1 | 2 | 3;
type Place = "bottom" | "top" | "left" | "right";
/** Tops of the boards point toward the center, the same way player-layout.svg draws the arrows. */
type Rotation = 0 | 180 | 90 | -90;

function Seat({
  name,
  local = false,
  board,
  cubes,
  rotation,
  place,
  cards,
}: {
  name: string;
  local?: boolean;
  board: Board;
  cubes: ReadonlyMap<HexId, number>;
  rotation: Rotation;
  place: Place;
  cards: AnimalCard[];
}) {
  const rotClass = rotation === 90 ? "is-cw" : rotation === -90 ? "is-ccw" : rotation === 180 ? "is-flip" : "";
  return (
    <section className={`h-seat is-${place} ${local ? "is-local" : "is-opponent"}`} aria-label={name}>
      <div className={`h-seat-rot ${rotClass}`}>
        <div className="h-seat-stack">
          <div className="h-seat-cards">
            {cards.map((card) => (
              <CardPreview key={card.id} card={card} width={120} />
            ))}
          </div>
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
        </div>
      </div>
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
const DISK_STACK_STEP = 7;

function CenterPanel() {
  return (
    <section className="h-zone h-zone-center" aria-label="Center panel">
      <h2 className="h-section-title">Center</h2>
      <div className="h-center-body">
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
              const stackTop = cy - ((stack.length - 1) * DISK_STACK_STEP) / 2;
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
                  {stack.map((token, layer) => (
                    <circle
                      key={`${token}-${layer}`}
                      cx={cx}
                      cy={stackTop + layer * DISK_STACK_STEP}
                      r={DISK_RADIUS}
                      fill={TOKENS[token].color}
                    />
                  ))}
                </g>
              );
            })}
          </svg>
        </div>
        <ul className="h-center-offer" aria-label="Available cards">
          {AVAILABLE_CARDS.map((card) => (
            <li key={card.id} className="h-center-offer-card">
              <CardPreview card={card} width={64} />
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
  const you = player?.name ?? "Player 1";

  const scores = [
    { name: you, score: 12 },
    ...(count >= 2 ? [{ name: "Player 2", score: 9 }] : []),
    ...(count >= 3 ? [{ name: "Player 3", score: 7 }] : []),
  ];

  return (
    <main className="h-screen h-player-test" style={mapVars}>
      <div className="h-player-test-bar">
        <h1 className="h-section-title h-page-heading">Seating</h1>
        <div className="btn-group" role="group" aria-label="Number of players">
          {([1, 2, 3] as const).map((n) => (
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
            rotation={180}
            place="top"
            cards={SEAT_CARDS[2]}
          />
        )}
        <section className="h-zone h-accent-gold h-zone-round" aria-label="Round indicator">
          <h2 className="h-section-title">Round</h2>
          <p className="h-round-value">2</p>
        </section>

        {count === 3 && (
          <Seat
            name="Player 2"
            board={BOARD_2}
            cubes={NO_CUBES}
            rotation={90}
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
            rotation={-90}
            place="right"
            cards={SEAT_CARDS[3]}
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
          rotation={0}
          place="bottom"
          cards={SEAT_CARDS[1]}
        />
        <section className="h-zone h-accent-card h-zone-score" aria-label="Tokens and score">
          <h2 className="h-section-title">Tokens / score</h2>
          <ul className="h-zone-scroll h-score-list">
            {scores.map((row) => (
              <li key={row.name}>
                <span>{row.name}</span>
                <b>{row.score}</b>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
