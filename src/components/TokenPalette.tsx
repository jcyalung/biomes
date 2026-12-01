"use client";

import { TOKEN_TYPES, TOKENS, type Piece, type TokenType } from "@/lib/tokens";

interface TokenPaletteProps {
  selected: Piece | null;
  removeMode: boolean;
  onSelect: (token: TokenType) => void;
  onToggleRemove: () => void;
  onClear: () => void;
}

export default function TokenPalette({
  selected,
  removeMode,
  onSelect,
  onToggleRemove,
  onClear,
}: TokenPaletteProps) {
  return (
    <div className="card mb-3">
      <div className="card-header fw-semibold">Tokens</div>
      <div className="card-body">
        <div className="row g-2 mb-3">
          {TOKEN_TYPES.map((token) => {
            const active = !removeMode && selected === token;
            return (
              <div key={token} className="col-4">
                <button
                  type="button"
                  className={`btn w-100 d-flex flex-column align-items-center py-2 ${
                    active ? "btn-dark" : "btn-outline-secondary"
                  }`}
                  onClick={() => onSelect(token)}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={TOKENS[token].image} alt="" width={56} height={36} />
                  <span className="small mt-1">{TOKENS[token].label}</span>
                </button>
              </div>
            );
          })}
        </div>
        <div className="d-flex gap-2">
          <button
            type="button"
            className={`btn flex-fill ${removeMode ? "btn-danger" : "btn-outline-danger"}`}
            onClick={onToggleRemove}
          >
            Remove mode
          </button>
          <button type="button" className="btn btn-outline-secondary flex-fill" onClick={onClear}>
            Clear board
          </button>
        </div>
        <p className="text-muted small mt-2 mb-0">
          Click a hex to place the selected token. Place cubes from your active cards below.
          Right-click a hex (or use remove mode) to take off its top piece.
        </p>
      </div>
    </div>
  );
}
