import {
  fromAxial,
  hexId,
  isOnBoard,
  rotate60,
  toAxial,
  getHex,
  type Axial,
  type Board,
  type HexId,
} from "./board";
import type { PlacementResult, TokenType } from "./tokens";

/** An exact stack (bottom to top), or any finished building whatever its base. */
export type CellPattern = TokenType[] | "anyBuilding";

export interface CardCell extends Axial {
  pattern: CellPattern;
  cube?: true;
}

export interface AnimalCard {
  id: number;
  name: string;
  /** Offsets are relative to the cube cell at (0, 0); see `Axial` for directions. */
  cells: CardCell[];
  /** Points for 1, 2, 3... cubes placed; its length is the number of cubes on the card. */
  points: number[];
}

export const MAX_ACTIVE_CARDS = 4;

const T1: CellPattern = ["tree"];
const T2: CellPattern = ["trunk", "tree"];
const T3: CellPattern = ["trunk", "trunk", "tree"];
const M1: CellPattern = ["mountain"];
const M2: CellPattern = ["mountain", "mountain"];
const M3: CellPattern = ["mountain", "mountain", "mountain"];
const R: CellPattern = ["river"];
const F: CellPattern = ["field"];
const B: CellPattern = "anyBuilding";

type CellSpec = [q: number, r: number, pattern: CellPattern];

const card = (
  id: number,
  name: string,
  cubePattern: CellPattern,
  others: CellSpec[],
  points: number[],
): AnimalCard => ({
  id,
  name,
  cells: [
    { q: 0, r: 0, pattern: cubePattern, cube: true },
    ...others.map(([q, r, pattern]) => ({ q, r, pattern })),
  ],
  points,
});

/** Common shapes, relative to the cube cell. */
const LINE_2 = (a: CellPattern): CellSpec[] => [[-1, 0, a]];
const LINE_3 = (far: CellPattern, near: CellPattern): CellSpec[] => [
  [-2, 0, far],
  [-1, 0, near],
];
/** Two cells to the upper-left and lower-left of the cube cell. */
const LEFT_PAIR = (upper: CellPattern, lower: CellPattern): CellSpec[] => [
  [-1, 0, upper],
  [-1, 1, lower],
];
/** Cube cell on top, with cells to its lower-left and lower-right. */
const TENT = (left: CellPattern, right: CellPattern): CellSpec[] => [
  [-1, 1, left],
  [1, 0, right],
];
/** Cube cell on top, with cells to its lower-left, directly below, and lower-right. */
const CROWN = (p: CellPattern): CellSpec[] => [
  [-1, 1, p],
  [0, 1, p],
  [1, 0, p],
];

/** The 32 animal cards from LowVisionCards.pdf, numbered page by page, left to right, top to bottom. */
export const CARDS: AnimalCard[] = [
  card(1, "Crocodile", R, LINE_3(T3, R), [4, 9, 15]),
  card(2, "Otter", R, LINE_3(T1, T1), [5, 10, 16]),
  card(3, "Horseshoe crab", R, LEFT_PAIR(M1, M1), [4, 10, 16]),
  card(4, "Frog", R, LINE_2(T1), [2, 4, 6, 10, 15]),
  card(5, "Sardine", R, LINE_2(M3), [3, 6, 10, 15]),
  card(6, "Duck", R, LINE_2(B), [2, 4, 8, 13]),

  card(7, "Mouse", B, TENT(F, F), [5, 10, 17]),
  card(8, "Gecko", B, LINE_3(F, F), [5, 10, 16]),
  card(9, "Flamingo", R, LEFT_PAIR(F, F), [4, 10, 16]),
  card(10, "Peacock", B, TENT(R, R), [5, 10, 17]),
  card(11, "Squirrel", B, LINE_2(T3), [4, 9, 15]),
  card(12, "Porcupine", B, LEFT_PAIR(T2, T2), [5, 12]),

  card(13, "Snow monkey", M2, LEFT_PAIR(R, R), [5, 11]),
  card(14, "Wolf", T3, LEFT_PAIR(F, F), [4, 10, 16]),
  card(15, "Tree swallow", T3, TENT(R, R), [5, 11, 18]),
  card(16, "Penguin", M1, TENT(R, R), [4, 10, 16]),
  card(17, "Bat", M1, LINE_2(T3), [3, 6, 10, 15]),
  card(18, "Fox", M1, LINE_3(F, M1), [4, 9, 16]),

  card(19, "Llama", F, LINE_3(M2, F), [5, 12]),
  card(20, "Crow", F, TENT(B, B), [4, 9]),
  card(21, "Bohemian waxwing", M3, LINE_2(F), [5, 11]),
  card(22, "Snow fox", F, TENT(T2, T2), [5, 10, 17]),
  card(23, "Ladybug", F, LINE_2(T1), [2, 5, 8, 12, 17]),
  card(24, "Meerkat", M1, LINE_2(F), [2, 5, 9, 14]),

  card(25, "Bee", T2, CROWN(F), [8, 18]),
  card(26, "Brown bear", T1, LEFT_PAIR(M2, M2), [5, 11]),
  card(27, "Parrot", T2, LEFT_PAIR(R, R), [4, 9, 14]),
  card(28, "Rabbit", T1, LINE_3(B, T1), [5, 10, 17]),
  card(29, "Hog", T2, LINE_2(B), [4, 8, 13]),
  card(30, "Koala", T2, LINE_2(T1), [3, 6, 10, 15]),

  card(31, "Raccoon", F, CROWN(R), [6, 12]),
  card(32, "Panther", F, LINE_3(T2, T2), [5, 11]),
];

const CARD_BY_ID = new Map(CARDS.map((c) => [c.id, c]));

export const getCard = (id: number): AnimalCard => CARD_BY_ID.get(id)!;

/** The token the cube must sit on, which sets the colour band on the card. */
export const cubeToken = (c: AnimalCard): TokenType => {
  const { pattern } = c.cells.find((cell) => cell.cube)!;
  return pattern === "anyBuilding" ? "building" : pattern[pattern.length - 1];
};

export const cardPoints = (c: AnimalCard, cubesPlaced: number): number =>
  cubesPlaced > 0 ? c.points[Math.min(cubesPlaced, c.points.length) - 1] : 0;

export function stackMatches(stack: TokenType[], pattern: CellPattern): boolean {
  if (pattern === "anyBuilding") {
    return stack.length === 2 && stack[1] === "building";
  }
  return stack.length === pattern.length && stack.every((token, i) => token === pattern[i]);
}

const rotateTimes = (offset: Axial, turns: number): Axial => {
  let result = offset;
  for (let i = 0; i < turns; i++) result = rotate60(result);
  return result;
};

/**
 * Where each card cell lands when the cube cell sits on `anchor` and the card is turned
 * `turns` sixths clockwise, or null if any cell falls off the map.
 */
export function placeLayout(c: AnimalCard, anchor: HexId, turns: number): HexId[] | null {
  const { col, row } = getHex(anchor);
  const origin = toAxial(col, row);
  const ids: HexId[] = [];
  for (const cell of c.cells) {
    const offset = rotateTimes(cell, turns);
    const pos = fromAxial({ q: origin.q + offset.q, r: origin.r + offset.r });
    if (!isOnBoard(pos.col, pos.row)) return null;
    ids.push(hexId(pos.col, pos.row));
  }
  return ids;
}

export function layoutMatchesAt(board: Board, c: AnimalCard, anchor: HexId): boolean {
  for (let turns = 0; turns < 6; turns++) {
    const ids = placeLayout(c, anchor, turns);
    if (ids && c.cells.every((cell, i) => stackMatches(board[ids[i]], cell.pattern))) {
      return true;
    }
  }
  return false;
}

export function canPlaceCube(
  board: Board,
  cubes: ReadonlyMap<HexId, number>,
  c: AnimalCard,
  hex: HexId,
): PlacementResult {
  if (cubes.has(hex)) {
    return { ok: false, reason: "A cube is already on this token." };
  }
  if (!layoutMatchesAt(board, c, hex)) {
    return { ok: false, reason: `The ${c.name} layout is not on the map around this hex.` };
  }
  return { ok: true };
}

/** The stack to build for a cell when loading a card's layout onto the board. */
export const sampleStack = (pattern: CellPattern): TokenType[] =>
  pattern === "anyBuilding" ? ["trunk", "building"] : [...pattern];

/** Hex ids ordered from the middle of the map outwards, for centring loaded layouts. */
export const centreFirst = (ids: HexId[]): HexId[] => {
  const centre = toAxial(2, 2);
  const distance = (id: HexId) => {
    const { col, row } = getHex(id);
    const a = toAxial(col, row);
    const dq = a.q - centre.q;
    const dr = a.r - centre.r;
    return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
  };
  return [...ids].sort((a, b) => distance(a) - distance(b));
};
