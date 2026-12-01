"use client";

import { useState } from "react";
import { getHex, HEXES, type Board, type Hex, type HexId } from "@/lib/board";
import { CUBE, MAX_STACK_HEIGHT, TOKENS } from "@/lib/tokens";

/** Larger hex radius so the honeycomb reads clearly in the player view. */
const R = 58;
const ROW_STEP = Math.sqrt(3) * R;
const PADDING = 14;
const TOKEN_W = R * 1.25;
const TOKEN_H = TOKEN_W * (92 / 142);
/** Distance between a token's top and bottom faces (65 of the image's 92 units), plus a visible gap. */
const STACK_GAP = 3;
const STACK_STEP = TOKEN_H * (65 / 92) + STACK_GAP;
/** Centre of a token's top face, 13 of the image's 92 units below its top edge. */
const TOP_FACE_OFFSET = TOKEN_H * (13 / 92);
const CUBE_W = TOKEN_W * 0.4;
const CUBE_H = CUBE_W * (52 / 44);

/** Top of the token at `level` in a stack whose bottom token is centred at `cy`. */
const tokenTop = (cy: number, level: number) => cy - TOKEN_H / 2 - level * STACK_STEP;

/** The cube's bottom corner sits a little below the centre of the top face so it looks seated. */
const cubeTop = (cy: number, stackSize: number) =>
  tokenTop(cy, stackSize - 1) + TOP_FACE_OFFSET - CUBE_H * 0.75;

const stackTop = (cy: number, stackSize: number, hasCube: boolean) =>
  hasCube ? cubeTop(cy, stackSize) : tokenTop(cy, stackSize - 1);

/** Room above so the tallest stack (3 tokens and a cube) is not clipped. */
const STACK_PAD = PADDING + Math.max(0, -stackTop(0, MAX_STACK_HEIGHT, true) - ROW_STEP / 2);
const CONTENT_WIDTH = 8 * R + PADDING * 2;
/** Prefer hex width for the square so hexes fill the board; keep stack headroom on top. */
const CONTENT_HEIGHT = 5 * ROW_STEP + STACK_PAD + PADDING;
const SIZE = Math.max(CONTENT_WIDTH, CONTENT_HEIGHT);
const WIDTH = SIZE;
const HEIGHT = SIZE;
const OFFSET_X = (SIZE - CONTENT_WIDTH) / 2;
const OFFSET_Y = (SIZE - CONTENT_HEIGHT) / 2;

/** ViewBox size, so seating and the map test can scale the board to the viewport. */
export const MAP_WIDTH = WIDTH;
export const MAP_HEIGHT = HEIGHT;

const hexCenter = (col: number, row: number) => ({
  x: OFFSET_X + PADDING + R + col * 1.5 * R,
  y: OFFSET_Y + STACK_PAD + ROW_STEP / 2 + row * ROW_STEP + (col % 2 === 1 ? ROW_STEP / 2 : 0),
});

/** Rounded so server and browser trig results render the same attribute. */
const hexPoints = (cx: number, cy: number, r: number) =>
  Array.from({ length: 6 }, (_, i) => {
    const angle = (Math.PI / 3) * i;
    return `${(cx + r * Math.cos(angle)).toFixed(2)},${(cy + r * Math.sin(angle)).toFixed(2)}`;
  }).join(" ");

const HEX_HALF_H = (Math.sqrt(3) / 2) * (R - 4);
/** Narrower than the hex's full width so the pointed side corners don't count as overlap. */
const HEX_HALF_W = 0.75 * (R - 4);

/** Whether a stack drawn on `stackHex` covers part of `targetHex`. */
function stackCovers(stackHex: Hex, stackSize: number, hasCube: boolean, targetHex: Hex): boolean {
  if (stackSize === 0 || stackHex.id === targetHex.id) return false;
  const s = hexCenter(stackHex.col, stackHex.row);
  const t = hexCenter(targetHex.col, targetHex.row);
  const top = stackTop(s.y, stackSize, hasCube);
  const bottom = s.y + TOKEN_H / 2;
  return (
    Math.abs(s.x - t.x) < TOKEN_W / 2 + HEX_HALF_W &&
    top < t.y + HEX_HALF_H &&
    bottom > t.y - HEX_HALF_H
  );
}

interface PlayerMapProps {
  board: Board;
  cubes: ReadonlyMap<HexId, number>;
  removeMode: boolean;
  /** Whether the selected piece can go on a hex, or null when nothing is selected. */
  canPlaceAt: ((hex: HexId) => boolean) | null;
  onPlace: (hex: HexId) => void;
  onRemove: (hex: HexId) => void;
}

export default function PlayerMap({
  board,
  cubes,
  removeMode,
  canPlaceAt,
  onPlace,
  onRemove,
}: PlayerMapProps) {
  const [hovered, setHovered] = useState<HexId | null>(null);

  const outlineFor = (id: HexId) => {
    if (id !== hovered) return "#1f1f1f";
    if (removeMode) return board[id].length > 0 ? "#dc3545" : "#1f1f1f";
    if (!canPlaceAt) return "#1f1f1f";
    return canPlaceAt(id) ? "#198754" : "#dc3545";
  };

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="w-100"
      style={{ maxWidth: 560, userSelect: "none" }}
      onMouseLeave={() => setHovered(null)}
    >
      <rect x={0} y={0} width={WIDTH} height={HEIGHT} rx={28} fill="#fdbb5c" />
      {HEXES.map(({ id, col, row }) => {
        const { x, y } = hexCenter(col, row);
        return (
          <polygon
            key={id}
            points={hexPoints(x, y, R - 4)}
            fill="#fdbb5c"
            stroke={outlineFor(id)}
            strokeWidth={id === hovered ? 7 : 6}
            strokeLinejoin="round"
            style={{ cursor: "pointer" }}
            onMouseEnter={() => setHovered(id)}
            onClick={() => (removeMode ? onRemove(id) : onPlace(id))}
            onContextMenu={(e) => {
              e.preventDefault();
              onRemove(id);
            }}
          />
        );
      })}
      {/* Tokens are drawn after every hex, front rows last, so tall stacks overlap the hexes behind them. */}
      {[...HEXES]
        .sort((a, b) => hexCenter(a.col, a.row).y - hexCenter(b.col, b.row).y)
        .map((hex) => {
          const { x, y } = hexCenter(hex.col, hex.row);
          const stack = board[hex.id];
          const hasCube = cubes.has(hex.id);
          const faded =
            hovered !== null && stackCovers(hex, stack.length, hasCube, getHex(hovered));
          return (
            <g
              key={hex.id}
              opacity={faded ? 0.25 : 1}
              pointerEvents="none"
              style={{ transition: "opacity 120ms" }}
            >
              {stack.map((token, level) => (
                <image
                  key={level}
                  href={TOKENS[token].image}
                  x={x - TOKEN_W / 2}
                  y={tokenTop(y, level)}
                  width={TOKEN_W}
                  height={TOKEN_H}
                />
              ))}
              {hasCube && (
                <image
                  href={CUBE.image}
                  x={x - CUBE_W / 2}
                  y={cubeTop(y, stack.length)}
                  width={CUBE_W}
                  height={CUBE_H}
                />
              )}
            </g>
          );
        })}
    </svg>
  );
}
