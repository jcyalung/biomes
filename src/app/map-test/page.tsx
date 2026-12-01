"use client";

import { useMemo, useState } from "react";
import CardsPanel from "@/components/CardsPanel";
import PlayerMap from "@/components/PlayerMap";
import ScorePanel, { type ScoringMode, type TurnRecord } from "@/components/ScorePanel";
import StructureSummary from "@/components/StructureSummary";
import TokenPalette from "@/components/TokenPalette";
import { emptyBoard, HEXES, type Board, type HexId } from "@/lib/board";
import {
  canPlaceCube,
  centreFirst,
  getCard,
  MAX_ACTIVE_CARDS,
  placeLayout,
  sampleStack,
} from "@/lib/cards";
import { scoreBoard, type CardProgress, type ScoreBreakdown } from "@/lib/scoring";
import { countStructures } from "@/lib/structures";
import { canPlaceToken, type Piece, type PlacementResult } from "@/lib/tokens";

const TOKENS_PER_TURN = 3;

type Cubes = ReadonlyMap<HexId, number>;

interface Turn {
  number: number;
  /** Hexes placed on this turn, in placement order (a hex repeats if stacked twice). */
  placed: HexId[];
  /** Hexes that got a cube this turn; cubes don't count toward the token limit. */
  cubes: HexId[];
}

const firstTurn = (): Turn => ({ number: 1, placed: [], cubes: [] });

const progressFor = (takenCards: number[], cubes: Cubes): CardProgress[] =>
  takenCards.map((cardId) => ({
    cardId,
    cubes: [...cubes.values()].filter((id) => id === cardId).length,
  }));

export default function MapTestPage() {
  const [board, setBoard] = useState<Board>(emptyBoard);
  const [cubes, setCubes] = useState<Cubes>(() => new Map());
  const [takenCards, setTakenCards] = useState<number[]>([]);
  const [selected, setSelected] = useState<Piece | null>("tree");
  const [removeMode, setRemoveMode] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [scoringMode, setScoringMode] = useState<ScoringMode>("endGame");
  const [scoreResult, setScoreResult] = useState<{
    breakdown: ScoreBreakdown;
    board: Board;
    cubes: Cubes;
  } | null>(null);
  const [turn, setTurn] = useState<Turn>(firstTurn);
  const [turnHistory, setTurnHistory] = useState<TurnRecord[]>([]);
  /** Score when turn tracking started, so turn 1 only counts its own points. */
  const [startingTotal, setStartingTotal] = useState(0);

  const summary = useMemo(() => countStructures(board), [board]);
  const progress = useMemo(() => progressFor(takenCards, cubes), [takenCards, cubes]);
  const activeCards = progress
    .filter((p) => p.cubes < getCard(p.cardId).points.length)
    .map((p) => p.cardId);

  const resetScoring = (startBoard: Board, startProgress: CardProgress[]) => {
    setScoreResult(null);
    setTurn(firstTurn());
    setTurnHistory([]);
    setStartingTotal(scoreBoard(startBoard, startProgress).total);
  };

  const check = (piece: Piece, hex: HexId): PlacementResult => {
    if (typeof piece === "string") return canPlaceToken(board[hex], cubes.has(hex), piece);
    if (!activeCards.includes(piece.cardId)) {
      return { ok: false, reason: `Card ${piece.cardId} has no cubes left to place.` };
    }
    return canPlaceCube(board, cubes, getCard(piece.cardId), hex);
  };

  const place = (hex: HexId) => {
    if (!selected) return;
    const isCube = typeof selected !== "string";
    if (!isCube && scoringMode === "perTurn" && turn.placed.length >= TOKENS_PER_TURN) {
      setError("End your turn to place more tokens.");
      return;
    }
    const result = check(selected, hex);
    if (!result.ok) {
      setError(result.reason);
      return;
    }
    setError(null);
    if (isCube) {
      setCubes(new Map(cubes).set(hex, selected.cardId));
      if (scoringMode === "perTurn") setTurn({ ...turn, cubes: [...turn.cubes, hex] });
      return;
    }
    setBoard({ ...board, [hex]: [...board[hex], selected] });
    if (scoringMode === "perTurn") {
      setTurn({ ...turn, placed: [...turn.placed, hex] });
    }
  };

  const remove = (hex: HexId) => {
    if (cubes.has(hex)) {
      if (scoringMode === "perTurn") {
        if (!turn.cubes.includes(hex)) {
          setError("You can only take back cubes placed this turn.");
          return;
        }
        setTurn({ ...turn, cubes: turn.cubes.filter((id) => id !== hex) });
      }
      const next = new Map(cubes);
      next.delete(hex);
      setCubes(next);
      setError(null);
      return;
    }
    if (board[hex].length === 0) return;
    if (scoringMode === "perTurn") {
      const index = turn.placed.lastIndexOf(hex);
      if (index === -1) {
        setError("You can only take back tokens placed this turn.");
        return;
      }
      setTurn({ ...turn, placed: turn.placed.filter((_, i) => i !== index) });
    }
    setError(null);
    setBoard({ ...board, [hex]: board[hex].slice(0, -1) });
  };

  const takeCard = (cardId: number) => {
    if (takenCards.includes(cardId)) {
      setError(`Card ${cardId} is already taken.`);
      return;
    }
    if (activeCards.length >= MAX_ACTIVE_CARDS) {
      setError(`You can have at most ${MAX_ACTIVE_CARDS} active cards.`);
      return;
    }
    setTakenCards([...takenCards, cardId]);
    setError(null);
  };

  const removeCard = (cardId: number) => {
    setTakenCards(takenCards.filter((id) => id !== cardId));
    setCubes(new Map([...cubes].filter(([, id]) => id !== cardId)));
    setTurn({ ...turn, cubes: turn.cubes.filter((hex) => cubes.get(hex) !== cardId) });
    if (typeof selected !== "string" && selected?.cardId === cardId) setSelected(null);
    setError(null);
  };

  const loadLayout = (cardId: number) => {
    const card = getCard(cardId);
    const anchors = centreFirst(HEXES.map((hex) => hex.id));
    for (let turns = 0; turns < 6; turns++) {
      const anchor = anchors.find((id) => placeLayout(card, id, turns));
      if (!anchor) continue;
      const ids = placeLayout(card, anchor, turns)!;
      const next = emptyBoard();
      card.cells.forEach((cell, i) => {
        next[ids[i]] = sampleStack(cell.pattern);
      });
      const noCubes = new Map<HexId, number>();
      setBoard(next);
      setCubes(noCubes);
      setError(null);
      resetScoring(next, progressFor(takenCards, noCubes));
      return;
    }
    setError(`Card ${cardId}'s layout does not fit on the map.`);
  };

  const calculateScore = () =>
    setScoreResult({ breakdown: scoreBoard(board, progress), board, cubes });

  const endTurn = () => {
    const breakdown = scoreBoard(board, progress);
    const previousTotal = turnHistory.at(-1)?.total ?? startingTotal;
    setTurnHistory([
      ...turnHistory,
      { turn: turn.number, total: breakdown.total, gained: breakdown.total - previousTotal },
    ]);
    setScoreResult({ breakdown, board, cubes });
    setTurn({ number: turn.number + 1, placed: [], cubes: [] });
    setError(null);
  };

  return (
    <main className="container py-4">
      <h1 className="h3 mb-4">Map test</h1>
      <div className="row g-4">
        <div className="col-lg-7 d-flex flex-column align-items-center">
          <PlayerMap
            board={board}
            cubes={cubes}
            removeMode={removeMode}
            canPlaceAt={selected ? (hex) => check(selected, hex).ok : null}
            onPlace={place}
            onRemove={remove}
          />
          {error && (
            <div className="alert alert-warning w-100 mt-3 mb-0" style={{ maxWidth: 560 }}>
              {error}
            </div>
          )}
        </div>
        <div className="col-lg-5">
          <TokenPalette
            selected={selected}
            removeMode={removeMode}
            onSelect={(token) => {
              setSelected(token);
              setRemoveMode(false);
            }}
            onToggleRemove={() => setRemoveMode((on) => !on)}
            onClear={() => {
              const cleared = emptyBoard();
              const noCubes = new Map<HexId, number>();
              setBoard(cleared);
              setCubes(noCubes);
              setError(null);
              resetScoring(cleared, progressFor(takenCards, noCubes));
            }}
          />
          <CardsPanel
            progress={progress}
            activeCards={activeCards}
            selectedCubeCard={typeof selected === "string" ? null : (selected?.cardId ?? null)}
            removeMode={removeMode}
            onLoad={loadLayout}
            onTake={takeCard}
            onRemove={removeCard}
            onSelectCube={(cardId) => {
              setSelected({ kind: "cube", cardId });
              setRemoveMode(false);
            }}
          />
          <ScorePanel
            mode={scoringMode}
            onModeChange={(mode) => {
              setScoringMode(mode);
              setError(null);
              resetScoring(board, progress);
            }}
            breakdown={scoreResult?.breakdown ?? null}
            stale={
              scoreResult !== null && (scoreResult.board !== board || scoreResult.cubes !== cubes)
            }
            onCalculate={calculateScore}
            turnNumber={turn.number}
            placedThisTurn={turn.placed.length}
            tokensPerTurn={TOKENS_PER_TURN}
            history={turnHistory}
            onEndTurn={endTurn}
          />
          <StructureSummary summary={summary} />
        </div>
      </div>
    </main>
  );
}
