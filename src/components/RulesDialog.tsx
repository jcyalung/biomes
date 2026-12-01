"use client";

import Modal from "@/components/Modal";
import { CUBE, TOKENS, type TokenType } from "@/lib/tokens";

const PLACEMENT: { token: TokenType; rule: string }[] = [
  {
    token: "trunk",
    rule: "On an empty hex, or on one other trunk. Trunks alone are an unfinished tree and score nothing.",
  },
  {
    token: "tree",
    rule: "On an empty hex or on one or two trunks. Nothing stacks on a tree. A tree is at most 3 tokens tall.",
  },
  {
    token: "building",
    rule: "On an empty hex, or on a single trunk, mountain, or building. A finished building is two tokens with red on top.",
  },
  {
    token: "mountain",
    rule: "On an empty hex or on one or two mountains, up to 3 tall. A building may sit on a single mountain.",
  },
  {
    token: "river",
    rule: "On an empty hex only. A river is neighbouring blue tokens. Nothing stacks on a river.",
  },
  {
    token: "field",
    rule: "On an empty hex only. Nothing stacks on a field. Three or more connected yellow tokens are a field.",
  },
];

const SCORING: { token: TokenType; rule: string }[] = [
  { token: "tree", rule: "Height 1 scores 1, height 2 scores 3, height 3 scores 7." },
  {
    token: "building",
    rule: "5 points when at least 3 different colours touch it, counting the top token of each neighbour. Otherwise 0.",
  },
  {
    token: "mountain",
    rule: "0 if it stands alone. In a range of two or more: height 1 scores 1, height 2 scores 3, height 3 scores 7.",
  },
  {
    token: "river",
    rule: "Length 1 scores 0, then 2, 5, 8, 11 and 15 through length 6. Each token past 6 adds 4.",
  },
  {
    token: "field",
    rule: "5 points for each group of 3 or more connected fields. Joining two fields merges them into one.",
  },
];

function TokenRule({ token, rule }: { token: TokenType; rule: string }) {
  const info = TOKENS[token];
  return (
    <li className="h-rule-token">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={info.image} alt="" width={44} height={28} />
      <span>
        <strong>{info.label}. </strong>
        {rule}
      </span>
    </li>
  );
}

export default function RulesDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal
      open={open}
      title="Rules"
      onClose={onClose}
      footer={
        <button type="button" className="btn btn-primary" onClick={onClose}>
          Close
        </button>
      }
    >
      <h2 className="h-section-title">Goal of the game</h2>
      <p>
        Shape the highest-scoring landscape. Points come from trees, buildings, mountains, rivers, fields,
        and the animal cards you complete.
      </p>

      <h2 className="h-section-title">Your turn</h2>
      <ul>
        <li>Take 3 nature tokens and place all of them on your map.</li>
        <li>You may take 1 animal card. You can have up to 4 active cards at a time.</li>
        <li>You may place animal cubes from your active cards. Cubes are optional and do not count as one of the 3 tokens.</li>
      </ul>

      <h2 className="h-section-title">Placing tokens</h2>
      <p>Stacks are at most 3 tokens tall. Nothing can be placed on a cube.</p>
      <ul className="h-rules-list">
        {PLACEMENT.map((item) => (
          <TokenRule key={item.token} token={item.token} rule={item.rule} />
        ))}
      </ul>

      <h2 className="h-section-title">Animal cards</h2>
      <ul className="h-rules-list">
        <li className="h-rule-token">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={CUBE.image} alt="" width={32} height={36} />
          <span>
            The habitat on the card must sit on your map. You may turn it to any orientation. Tree and mountain
            heights must match the card exactly. A building space accepts any finished building.
          </span>
        </li>
      </ul>
      <ul>
        <li>The cube goes on the marked space, on the bottom-most token of that stack, and that space must be empty.</li>
        <li>A card is complete when it is empty — every cube has been placed. Set it aside. It no longer counts toward your 4 active cards, and you may take another.</li>
      </ul>

      <h2 className="h-section-title">Scoring</h2>
      <ul className="h-rules-list">
        {SCORING.map((item) => (
          <TokenRule key={item.token} token={item.token} rule={item.rule} />
        ))}
      </ul>
      <p>Each animal card scores the points printed for the number of cubes you placed on it.</p>

      <h2 className="h-section-title">End of the game</h2>
      <p className="mb-0">
        When the supply can no longer give every player another set of 3 tokens, finish the round so each
        player has had the same number of turns. Then score every landscape and every animal card. The highest
        total wins.
      </p>
    </Modal>
  );
}
