"use client";

import type { ScoreBreakdown, ScoreCategory } from "@/lib/scoring";

export type ScoringMode = "endGame" | "perTurn";

export interface TurnRecord {
  turn: number;
  total: number;
  gained: number;
}

interface ScorePanelProps {
  mode: ScoringMode;
  onModeChange: (mode: ScoringMode) => void;
  breakdown: ScoreBreakdown | null;
  stale: boolean;
  onCalculate: () => void;
  turnNumber: number;
  placedThisTurn: number;
  tokensPerTurn: number;
  history: TurnRecord[];
  onEndTurn: () => void;
}

const MODES: { mode: ScoringMode; label: string }[] = [
  { mode: "endGame", label: "End of game" },
  { mode: "perTurn", label: "Every turn" },
];

const CATEGORY_LABELS: Record<ScoreCategory, string> = {
  trees: "Trees",
  buildings: "Buildings",
  mountains: "Mountains",
  rivers: "Rivers",
  fields: "Fields",
  cards: "Cards",
};

function categoryDetail(breakdown: ScoreBreakdown, category: ScoreCategory): string | null {
  switch (category) {
    case "trees":
      return breakdown.trees.map((t) => `height ${t.height}: ${t.points}`).join(", ");
    case "buildings":
      return breakdown.buildings
        .map((b) => `${b.neighborTypes.length} neighbour types: ${b.points}`)
        .join(", ");
    case "mountains":
      return breakdown.mountains
        .map((m) => `height ${m.height}${m.inRange ? "" : " (alone)"}: ${m.points}`)
        .join(", ");
    case "rivers":
      return breakdown.rivers.map((r) => `length ${r.length}: ${r.points}`).join(", ");
    case "fields":
      return breakdown.fields.map((f) => `${f.hexes.length} tokens: ${f.points}`).join(", ");
    case "cards":
      return breakdown.cards
        .map((c) => `Card ${c.cardId}: ${c.cubes} ${c.cubes === 1 ? "cube" : "cubes"} = ${c.points}`)
        .join(", ");
  }
}

function BreakdownTable({ breakdown }: { breakdown: ScoreBreakdown }) {
  const categories = Object.keys(CATEGORY_LABELS) as ScoreCategory[];
  return (
    <table className="table table-sm mb-0">
      <tbody>
        {categories.map((category) => {
          const detail = categoryDetail(breakdown, category);
          return (
            <tr key={category}>
              <td>
                {CATEGORY_LABELS[category]}
                {detail && <div className="small text-muted">{detail}</div>}
              </td>
              <td className="text-end align-top">{breakdown.totals[category]}</td>
            </tr>
          );
        })}
        <tr className="fw-bold">
          <td>Total</td>
          <td className="text-end">{breakdown.total}</td>
        </tr>
      </tbody>
    </table>
  );
}

export default function ScorePanel({
  mode,
  onModeChange,
  breakdown,
  stale,
  onCalculate,
  turnNumber,
  placedThisTurn,
  tokensPerTurn,
  history,
  onEndTurn,
}: ScorePanelProps) {
  return (
    <div className="card mb-3">
      <div className="card-header d-flex justify-content-between align-items-center">
        <span className="fw-semibold">Score</span>
        <div className="btn-group btn-group-sm" role="group" aria-label="Scoring mode">
          {MODES.map((option) => (
            <button
              key={option.mode}
              type="button"
              className={`btn ${mode === option.mode ? "btn-primary" : "btn-outline-primary"}`}
              onClick={() => mode !== option.mode && onModeChange(option.mode)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
      <div className="card-body">
        {mode === "endGame" ? (
          <>
            <button type="button" className="btn btn-success w-100 mb-3" onClick={onCalculate}>
              Calculate score
            </button>
            {stale && (
              <div className="alert alert-info py-2 small">
                Board changed since last calculation, recalculate.
              </div>
            )}
            {breakdown ? (
              <BreakdownTable breakdown={breakdown} />
            ) : (
              <p className="text-muted small mb-0">Press &quot;Calculate score&quot; to score the map.</p>
            )}
          </>
        ) : (
          <>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span>
                Turn {turnNumber}, tokens placed {placedThisTurn}/{tokensPerTurn}
              </span>
              <button type="button" className="btn btn-success btn-sm" onClick={onEndTurn}>
                End turn
              </button>
            </div>
            {history.length > 0 && (
              <table className="table table-sm mb-3">
                <thead>
                  <tr>
                    <th>Turn</th>
                    <th className="text-end">Gained</th>
                    <th className="text-end">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((record) => (
                    <tr key={record.turn}>
                      <td>{record.turn}</td>
                      <td className="text-end">
                        {record.gained >= 0 ? `+${record.gained}` : record.gained}
                      </td>
                      <td className="text-end">{record.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {breakdown ? (
              <>
                <div className="small text-muted mb-1">After turn {history.at(-1)?.turn}</div>
                <BreakdownTable breakdown={breakdown} />
              </>
            ) : (
              <p className="text-muted small mb-0">
                Place up to {tokensPerTurn} tokens, then press &quot;End turn&quot; to score.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
