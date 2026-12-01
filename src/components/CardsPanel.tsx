"use client";

import { useState } from "react";
import CardPreview from "@/components/CardPreview";
import { cardPoints, CARDS, getCard, MAX_ACTIVE_CARDS } from "@/lib/cards";
import type { CardProgress } from "@/lib/scoring";

interface CardsPanelProps {
  progress: CardProgress[];
  activeCards: number[];
  selectedCubeCard: number | null;
  removeMode: boolean;
  onLoad: (cardId: number) => void;
  onTake: (cardId: number) => void;
  onRemove: (cardId: number) => void;
  onSelectCube: (cardId: number) => void;
}

export default function CardsPanel({
  progress,
  activeCards,
  selectedCubeCard,
  removeMode,
  onLoad,
  onTake,
  onRemove,
  onSelectCube,
}: CardsPanelProps) {
  const [browsing, setBrowsing] = useState(1);
  const browsed = getCard(browsing);
  const taken = new Set(progress.map((p) => p.cardId));
  const completed = progress.filter((p) => !activeCards.includes(p.cardId));

  const cardRow = ({ cardId, cubes }: CardProgress, active: boolean) => {
    const card = getCard(cardId);
    const placing = active && !removeMode && selectedCubeCard === cardId;
    return (
      <li key={cardId} className="list-group-item">
        <div className="d-flex justify-content-between align-items-center mb-1">
          <span className="fw-semibold">Card {cardId}</span>
          <span className="small text-muted">
            {cubes}/{card.points.length} cubes, {cardPoints(card, cubes)} pts
          </span>
        </div>
        <CardPreview card={card} width={120} />
        <div className="d-flex gap-2 mt-2">
          {active && (
            <button
              type="button"
              className={`btn btn-sm flex-fill ${placing ? "btn-dark" : "btn-outline-dark"}`}
              onClick={() => onSelectCube(cardId)}
            >
              Place cube
            </button>
          )}
          <button
            type="button"
            className="btn btn-sm btn-outline-danger flex-fill"
            onClick={() => onRemove(cardId)}
          >
            Remove
          </button>
        </div>
      </li>
    );
  };

  return (
    <div className="card mb-3">
      <div className="card-header fw-semibold">Animal cards</div>
      <div className="card-body">
        <div className="d-flex flex-wrap gap-1 mb-3">
          {CARDS.map(({ id }) => (
            <button
              key={id}
              type="button"
              className={`btn btn-sm ${
                id === browsing ? "btn-primary" : taken.has(id) ? "btn-secondary" : "btn-outline-secondary"
              }`}
              style={{ width: 38 }}
              onClick={() => setBrowsing(id)}
            >
              {id}
            </button>
          ))}
        </div>
        <div className="border rounded p-2 mb-3">
          <div className="fw-semibold mb-1">Card {browsed.id}</div>
          <CardPreview card={browsed} width={170} />
          <div className="d-flex gap-2 mt-2">
            <button
              type="button"
              className="btn btn-sm btn-outline-primary flex-fill"
              onClick={() => onLoad(browsed.id)}
            >
              Load onto board
            </button>
            <button
              type="button"
              className="btn btn-sm btn-primary flex-fill"
              disabled={taken.has(browsed.id)}
              onClick={() => onTake(browsed.id)}
            >
              {taken.has(browsed.id) ? "Taken" : "Take card"}
            </button>
          </div>
        </div>
        <div className="small text-muted mb-1">
          Active cards ({activeCards.length}/{MAX_ACTIVE_CARDS})
        </div>
        {activeCards.length > 0 ? (
          <ul className="list-group mb-2">
            {progress.filter((p) => activeCards.includes(p.cardId)).map((p) => cardRow(p, true))}
          </ul>
        ) : (
          <p className="small text-muted">Take a card to place its cubes.</p>
        )}
        {completed.length > 0 && (
          <>
            <div className="small text-muted mb-1">Completed cards</div>
            <ul className="list-group">{completed.map((p) => cardRow(p, false))}</ul>
          </>
        )}
      </div>
    </div>
  );
}
