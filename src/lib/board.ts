import type { TokenType } from "./tokens";

export type HexId = string;

export interface Hex {
  id: HexId;
  col: number;
  row: number;
}

export type Board = Record<HexId, TokenType[]>;

/** Hexes per column; odd columns sit half a hex lower than even ones. */
export const COLUMN_HEIGHTS = [5, 4, 5, 4, 5];

export const hexId = (col: number, row: number): HexId => `c${col}r${row}`;

export const isOnBoard = (col: number, row: number): boolean =>
  col >= 0 &&
  col < COLUMN_HEIGHTS.length &&
  row >= 0 &&
  row < COLUMN_HEIGHTS[col];

export const HEXES: Hex[] = COLUMN_HEIGHTS.flatMap((height, col) =>
  Array.from({ length: height }, (_, row) => ({ id: hexId(col, row), col, row })),
);

const HEX_BY_ID: Record<HexId, Hex> = Object.fromEntries(
  HEXES.map((hex) => [hex.id, hex]),
);

export const getHex = (id: HexId): Hex => HEX_BY_ID[id];

export function neighbors(col: number, row: number): Hex[] {
  const sideRows = col % 2 === 0 ? [row - 1, row] : [row, row + 1];
  const candidates: [number, number][] = [
    [col, row - 1],
    [col, row + 1],
    ...sideRows.flatMap((r): [number, number][] => [
      [col - 1, r],
      [col + 1, r],
    ]),
  ];
  return candidates
    .filter(([c, r]) => isOnBoard(c, r))
    .map(([c, r]) => HEX_BY_ID[hexId(c, r)]);
}

export const neighborIds = (id: HexId): HexId[] => {
  const { col, row } = getHex(id);
  return neighbors(col, row).map((hex) => hex.id);
};

export const emptyBoard = (): Board =>
  Object.fromEntries(HEXES.map((hex) => [hex.id, []]));

/**
 * Axial hex coordinates for the flat-top grid: (+1, 0) is lower-right, (+1, -1) upper-right,
 * (0, +1) straight down, (0, -1) straight up, (-1, +1) lower-left and (-1, 0) upper-left.
 */
export interface Axial {
  q: number;
  r: number;
}

export const toAxial = (col: number, row: number): Axial => ({
  q: col,
  r: row - (col - (col & 1)) / 2,
});

export const fromAxial = ({ q, r }: Axial): { col: number; row: number } => ({
  col: q,
  row: r + (q - (q & 1)) / 2,
});

/** Turns an axial offset one sixth of a turn clockwise around (0, 0). */
export const rotate60 = ({ q, r }: Axial): Axial => ({ q: -r, r: q + r });
