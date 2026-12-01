import type { AnimalCard, CellPattern } from "@/lib/cards";
import { CUBE, TOKENS } from "@/lib/tokens";

const S = 22;
const TOKEN_W = S * 1.25;
const TOKEN_H = TOKEN_W * (92 / 142);
const STACK_STEP = TOKEN_H * (65 / 92) + 2;
const CUBE_W = TOKEN_W * 0.45;
const CUBE_H = CUBE_W * (52 / 44);
const PAD = 6;
/** Room above the highest cell for a 3-high stack with a cube. */
const TOP_ROOM = TOKEN_H / 2 + 2 * STACK_STEP + CUBE_H * 0.6;

const BUILDING_IMAGES = ["/tokens/building-foundation.svg", TOKENS.building.image];

const imagesFor = (pattern: CellPattern) =>
  pattern === "anyBuilding" ? BUILDING_IMAGES : pattern.map((token) => TOKENS[token].image);

const hexPoints = (cx: number, cy: number, r: number) =>
  Array.from({ length: 6 }, (_, i) => {
    const angle = (Math.PI / 3) * i;
    return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`;
  }).join(" ");

export default function CardPreview({ card, width = 150 }: { card: AnimalCard; width?: number }) {
  const centres = card.cells.map(({ q, r }) => ({
    x: 1.5 * q * S,
    y: Math.sqrt(3) * (r + q / 2) * S,
  }));
  const minX = Math.min(...centres.map((c) => c.x)) - S - PAD;
  const maxX = Math.max(...centres.map((c) => c.x)) + S + PAD;
  const minY = Math.min(...centres.map((c) => c.y)) - TOP_ROOM - PAD;
  const maxY = Math.max(...centres.map((c) => c.y)) + (Math.sqrt(3) / 2) * S + PAD;

  const drawOrder = card.cells
    .map((cell, i) => ({ cell, ...centres[i] }))
    .sort((a, b) => a.y - b.y);

  return (
    <div className="d-flex align-items-center gap-2">
      <svg
        viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`}
        width={width}
        role="img"
        aria-label={`Card ${card.id} layout`}
      >
        {drawOrder.map(({ cell, x, y }) => (
          <polygon
            key={`hex-${cell.q}-${cell.r}`}
            points={hexPoints(x, y, S - 1.5)}
            fill="#fff"
            stroke="#333"
            strokeWidth={1.5}
          />
        ))}
        {drawOrder.map(({ cell, x, y }) => {
          const images = imagesFor(cell.pattern);
          const topY = y - TOKEN_H / 2 - (images.length - 1) * STACK_STEP;
          return (
            <g key={`stack-${cell.q}-${cell.r}`}>
              {images.map((href, level) => (
                <image
                  key={level}
                  href={href}
                  x={x - TOKEN_W / 2}
                  y={y - TOKEN_H / 2 - level * STACK_STEP}
                  width={TOKEN_W}
                  height={TOKEN_H}
                />
              ))}
              {cell.cube && (
                <image
                  href={CUBE.image}
                  x={x - CUBE_W / 2}
                  y={topY + TOKEN_H * (13 / 92) - CUBE_H * 0.75}
                  width={CUBE_W}
                  height={CUBE_H}
                />
              )}
            </g>
          );
        })}
      </svg>
      <div className="d-flex flex-column-reverse gap-1">
        {card.points.map((points, i) => (
          <span key={i} className="badge text-bg-light border text-dark">
            {points}
          </span>
        ))}
      </div>
    </div>
  );
}
