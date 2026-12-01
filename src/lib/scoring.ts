import { neighborIds, type Board, type HexId } from "./board";
import { cardPoints, getCard } from "./cards";
import { countStructures } from "./structures";
import type { TokenType } from "./tokens";

export type ScoreCategory = "trees" | "buildings" | "mountains" | "rivers" | "fields" | "cards";

export interface CardProgress {
  cardId: number;
  cubes: number;
}

export interface ScoreBreakdown {
  cards: (CardProgress & { points: number })[];
  trees: { hex: HexId; height: number; points: number }[];
  buildings: { hex: HexId; neighborTypes: TokenType[]; points: number }[];
  mountains: { hex: HexId; height: number; inRange: boolean; points: number }[];
  rivers: { hexes: HexId[]; length: number; points: number }[];
  fields: { hexes: HexId[]; points: number }[];
  totals: Record<ScoreCategory, number>;
  total: number;
}

/** Points for a tree or a mountain in a range, indexed by height. */
const HEIGHT_POINTS = [0, 1, 3, 7];
/** River points indexed by length, up to length 6. */
const RIVER_POINTS = [0, 0, 2, 5, 8, 11, 15];
const RIVER_POINTS_PER_EXTRA = 4;
const BUILDING_POINTS = 5;
const BUILDING_MIN_NEIGHBOR_TYPES = 3;
const FIELD_POINTS = 5;

export function riverPoints(length: number): number {
  const max = RIVER_POINTS.length - 1;
  return length <= max
    ? RIVER_POINTS[length]
    : RIVER_POINTS[max] + RIVER_POINTS_PER_EXTRA * (length - max);
}

const sum = (items: { points: number }[]) => items.reduce((total, i) => total + i.points, 0);

export function scoreBoard(board: Board, cardProgress: CardProgress[] = []): ScoreBreakdown {
  const structures = countStructures(board);

  const trees = structures.trees.map(({ hex, height }) => ({
    hex,
    height,
    points: HEIGHT_POINTS[height],
  }));

  const buildings = structures.buildings.map((hex) => {
    const neighborTypes = [
      ...new Set(
        neighborIds(hex)
          .map((id) => board[id][board[id].length - 1])
          .filter((top): top is TokenType => top !== undefined),
      ),
    ];
    return {
      hex,
      neighborTypes,
      points: neighborTypes.length >= BUILDING_MIN_NEIGHBOR_TYPES ? BUILDING_POINTS : 0,
    };
  });

  const rangeHexes = new Set(structures.mountainRanges.flatMap((range) => range.hexes));
  const mountains = structures.mountains.map(({ hex, height }) => {
    const inRange = rangeHexes.has(hex);
    return { hex, height, inRange, points: inRange ? HEIGHT_POINTS[height] : 0 };
  });

  const rivers = structures.rivers.map(({ hexes, length }) => ({
    hexes,
    length,
    points: riverPoints(length),
  }));

  const fields = structures.fields.map((hexes) => ({ hexes, points: FIELD_POINTS }));

  const cards = cardProgress.map((progress) => ({
    ...progress,
    points: cardPoints(getCard(progress.cardId), progress.cubes),
  }));

  const totals: Record<ScoreCategory, number> = {
    trees: sum(trees),
    buildings: sum(buildings),
    mountains: sum(mountains),
    rivers: sum(rivers),
    fields: sum(fields),
    cards: sum(cards),
  };

  return {
    trees,
    buildings,
    mountains,
    rivers,
    fields,
    cards,
    totals,
    total: Object.values(totals).reduce((a, b) => a + b, 0),
  };
}
