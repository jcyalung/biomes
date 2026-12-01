export const TOKEN_TYPES = [
  "building",
  "field",
  "mountain",
  "tree",
  "river",
  "trunk",
] as const;

export type TokenType = (typeof TOKEN_TYPES)[number];

export interface TokenInfo {
  label: string;
  color: string;
  image: string;
}

export const TOKENS: Record<TokenType, TokenInfo> = {
  building: { label: "Building", color: "#e5484d", image: "/tokens/building.svg" },
  field: { label: "Field", color: "#f5c542", image: "/tokens/field.svg" },
  mountain: { label: "Mountain", color: "#8b8d98", image: "/tokens/mountain.svg" },
  tree: { label: "Tree", color: "#46a758", image: "/tokens/tree.svg" },
  river: { label: "River", color: "#3e8ed0", image: "/tokens/river.svg" },
  trunk: { label: "Trunk", color: "#6f4518", image: "/tokens/trunk.svg" },
};

export const CUBE = { label: "Cube", image: "/tokens/cube.svg" };

/** Anything the player can put on the map: one of the 6 tokens, or a cube from an animal card. */
export type Piece = TokenType | { kind: "cube"; cardId: number };

export const MAX_STACK_HEIGHT = 3;

export type PlacementResult = { ok: true } | { ok: false; reason: string };

const allAre = (stack: TokenType[], type: TokenType) =>
  stack.every((token) => token === type);

const reject = (reason: string): PlacementResult => ({ ok: false, reason });

export function canPlace(stack: TokenType[], token: TokenType): PlacementResult {
  const top = stack[stack.length - 1];

  if (top === "tree" || top === "river" || top === "field") {
    return reject(`Nothing can be placed on top of a ${TOKENS[top].label.toLowerCase()}.`);
  }
  if (stack.length >= MAX_STACK_HEIGHT) {
    return reject(`Stacks can be at most ${MAX_STACK_HEIGHT} tokens tall.`);
  }

  switch (token) {
    case "trunk":
      return stack.length === 0 || (stack.length === 1 && top === "trunk")
        ? { ok: true }
        : reject("A trunk can only go on an empty hex or on one other trunk.");
    case "tree":
      return allAre(stack, "trunk")
        ? { ok: true }
        : reject("A tree can only go on an empty hex or on 1-2 trunks.");
    case "building":
      return stack.length === 0 ||
        (stack.length === 1 && (top === "trunk" || top === "mountain" || top === "building"))
        ? { ok: true }
        : reject("A building can only go on an empty hex or on a single trunk, mountain or building.");
    case "mountain":
      return allAre(stack, "mountain")
        ? { ok: true }
        : reject("A mountain can only go on an empty hex or on 1-2 mountains.");
    case "river":
    case "field":
      return stack.length === 0
        ? { ok: true }
        : reject(`A ${TOKENS[token].label.toLowerCase()} can only go on an empty hex.`);
  }
}

export function canPlaceToken(
  stack: TokenType[],
  hasCube: boolean,
  token: TokenType,
): PlacementResult {
  if (hasCube) {
    return reject("A cube is on this token, so nothing else can be placed on it.");
  }
  return canPlace(stack, token);
}
