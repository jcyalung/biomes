import { HEXES, neighborIds, type Board, type HexId } from "./board";
import type { TokenType } from "./tokens";

export interface TreeStructure {
  hex: HexId;
  height: number;
}

export interface MountainStructure {
  hex: HexId;
  height: number;
}

export interface MountainRange {
  hexes: HexId[];
  mountains: MountainStructure[];
}

export interface River {
  hexes: HexId[];
  /** Number of hexes on the longest shortest path through the river. */
  length: number;
}

export interface StructureSummary {
  trees: TreeStructure[];
  unfinishedTrees: HexId[];
  buildings: HexId[];
  unfinishedBuildings: HexId[];
  mountains: MountainStructure[];
  mountainRanges: MountainRange[];
  unfinishedMountainRanges: MountainRange[];
  rivers: River[];
  fields: HexId[][];
  unfinishedFields: HexId[][];
}

const topOf = (stack: TokenType[]) => stack[stack.length - 1];

function connectedGroups(hexes: HexId[]): HexId[][] {
  const remaining = new Set(hexes);
  const groups: HexId[][] = [];
  for (const start of hexes) {
    if (!remaining.has(start)) continue;
    remaining.delete(start);
    const group = [start];
    for (let i = 0; i < group.length; i++) {
      for (const next of neighborIds(group[i])) {
        if (remaining.delete(next)) group.push(next);
      }
    }
    groups.push(group);
  }
  return groups;
}

function bfsDistances(start: HexId, allowed: Set<HexId>): Map<HexId, number> {
  const dist = new Map([[start, 0]]);
  const queue = [start];
  for (let i = 0; i < queue.length; i++) {
    const current = queue[i];
    for (const next of neighborIds(current)) {
      if (allowed.has(next) && !dist.has(next)) {
        dist.set(next, dist.get(current)! + 1);
        queue.push(next);
      }
    }
  }
  return dist;
}

function riverLength(hexes: HexId[]): number {
  const allowed = new Set(hexes);
  let longest = 0;
  for (const start of hexes) {
    for (const d of bfsDistances(start, allowed).values()) {
      longest = Math.max(longest, d);
    }
  }
  return longest + 1;
}

export function countStructures(board: Board): StructureSummary {
  const summary: StructureSummary = {
    trees: [],
    unfinishedTrees: [],
    buildings: [],
    unfinishedBuildings: [],
    mountains: [],
    mountainRanges: [],
    unfinishedMountainRanges: [],
    rivers: [],
    fields: [],
    unfinishedFields: [],
  };
  const riverHexes: HexId[] = [];
  const fieldHexes: HexId[] = [];

  for (const { id } of HEXES) {
    const stack = board[id] ?? [];
    if (stack.length === 0) continue;
    const top = topOf(stack);

    if (top === "tree") {
      summary.trees.push({ hex: id, height: stack.length });
    } else if (stack.every((t) => t === "trunk")) {
      summary.unfinishedTrees.push(id);
    } else if (top === "building") {
      (stack.length === 2 ? summary.buildings : summary.unfinishedBuildings).push(id);
    } else if (stack.every((t) => t === "mountain")) {
      summary.mountains.push({ hex: id, height: stack.length });
    } else if (top === "river") {
      riverHexes.push(id);
    } else if (top === "field") {
      fieldHexes.push(id);
    }
  }

  const mountainByHex = new Map(summary.mountains.map((m) => [m.hex, m]));
  for (const hexes of connectedGroups([...mountainByHex.keys()])) {
    const range = { hexes, mountains: hexes.map((h) => mountainByHex.get(h)!) };
    (hexes.length >= 2 ? summary.mountainRanges : summary.unfinishedMountainRanges).push(range);
  }

  summary.rivers = connectedGroups(riverHexes).map((hexes) => ({
    hexes,
    length: riverLength(hexes),
  }));

  for (const group of connectedGroups(fieldHexes)) {
    (group.length >= 3 ? summary.fields : summary.unfinishedFields).push(group);
  }

  return summary;
}
