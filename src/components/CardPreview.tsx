import { cubeToken, type AnimalCard, type CellPattern } from "@/lib/cards";
import { CUBE, TOKENS } from "@/lib/tokens";

/** Card frame, in the units of src/pieces-svg/card-template.svg, cut down to a square. */
const CARD_W = 288;
const CARD_H = 288;
const WHITE_W = 263.4;
const CORNER = 56;
const BORDER_PX = 2;
/** Room around the card so the outer half of the border isn't clipped at small sizes. */
const FRAME_PAD = 3;
const FONT = "system-ui, -apple-system, 'Segoe UI', sans-serif";

const TITLE_X = 30;
const TITLE_BASELINE = 46;
const TITLE_SIZE = 28;
const TITLE_LINE = 30;
/** Names longer than this wrap onto a second line. */
const TITLE_MAX_CHARS = 11;

const TRACK_X = 235;
const TRACK_TOP = 14;
const TRACK_BOTTOM = CARD_H - 16;
const TRACK_MAX_STEP = 62;
const TRACK_CUBE_W = 28;
const TRACK_CUBE_H = TRACK_CUBE_W * (52 / 44);

/** The bottom-left area the layout is scaled to fit. */
const LAYOUT_LEFT = 8;
const LAYOUT_RIGHT = 214;
const LAYOUT_BOTTOM = CARD_H - 8;
const LAYOUT_MAX_SCALE = 1.7;

const S = 36;
const TOKEN_W = S * 1.25;
const TOKEN_H = TOKEN_W * (92 / 142);
const STACK_STEP = TOKEN_H * (65 / 92) + 2;
const CUBE_W = TOKEN_W * 0.45;
const CUBE_H = CUBE_W * (52 / 44);
/** Room above the highest cell for a 3-high stack with a cube. */
const TOP_ROOM = TOKEN_H / 2 + 2 * STACK_STEP + CUBE_H * 0.6;

const BUILDING_IMAGES = ["/tokens/building-foundation.svg", TOKENS.building.image];

const imagesFor = (pattern: CellPattern) =>
  pattern === "anyBuilding" ? BUILDING_IMAGES : pattern.map((token) => TOKENS[token].image);

/** Rounded so server and browser trig results render the same attribute. */
const hexPoints = (cx: number, cy: number, r: number) =>
  Array.from({ length: 6 }, (_, i) => {
    const angle = (Math.PI / 3) * i;
    return `${(cx + r * Math.cos(angle)).toFixed(2)},${(cy + r * Math.sin(angle)).toFixed(2)}`;
  }).join(" ");

function titleLines(name: string): string[] {
  const words = name.split(" ");
  if (name.length <= TITLE_MAX_CHARS || words.length === 1) return [name];
  const split = Math.ceil(words.length / 2);
  return [words.slice(0, split).join(" "), words.slice(split).join(" ")];
}

function Layout({ card, top }: { card: AnimalCard; top: number }) {
  const centres = card.cells.map(({ q, r }) => ({
    x: 1.5 * q * S,
    y: Math.sqrt(3) * (r + q / 2) * S,
  }));
  const minX = Math.min(...centres.map((c) => c.x)) - S;
  const maxX = Math.max(...centres.map((c) => c.x)) + S;
  const minY = Math.min(...centres.map((c) => c.y)) - TOP_ROOM;
  const maxY = Math.max(...centres.map((c) => c.y)) + (Math.sqrt(3) / 2) * S;
  const scale = Math.min(
    LAYOUT_MAX_SCALE,
    (LAYOUT_RIGHT - LAYOUT_LEFT) / (maxX - minX),
    (LAYOUT_BOTTOM - top) / (maxY - minY),
  );
  const dx = LAYOUT_LEFT - minX * scale;
  const dy = LAYOUT_BOTTOM - maxY * scale;

  const drawOrder = card.cells
    .map((cell, i) => ({ cell, ...centres[i] }))
    .sort((a, b) => a.y - b.y);

  return (
    <g transform={`translate(${dx} ${dy}) scale(${scale})`}>
      {drawOrder.map(({ cell, x, y }) => (
        <polygon
          key={`hex-${cell.q}-${cell.r}`}
          points={hexPoints(x, y, S - 3)}
          fill="#fff"
          stroke="#000"
          strokeWidth={5}
          strokeLinejoin="round"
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
    </g>
  );
}

interface CardPreviewProps {
  card: AnimalCard;
  /** Cubes already moved onto the map; they leave the card from the bottom up. */
  placed?: number;
  width?: number;
}

export default function CardPreview({ card, placed = 0, width = 150 }: CardPreviewProps) {
  const lines = titleLines(card.name);
  const pointsHighFirst = [...card.points].reverse();
  const cubesLeft = card.points.length - placed;
  const trackStep = Math.min(TRACK_MAX_STEP, (TRACK_BOTTOM - TRACK_TOP) / pointsHighFirst.length);

  return (
    <svg
      viewBox={`${-FRAME_PAD} ${-FRAME_PAD} ${CARD_W + 2 * FRAME_PAD} ${CARD_H + 2 * FRAME_PAD}`}
      width={width}
      role="img"
      aria-label={`${card.name}: ${card.points.length} cubes, worth ${card.points.join(", ")}`}
      style={{ display: "block" }}
    >
      <rect
        x={0}
        y={0}
        width={CARD_W}
        height={CARD_H}
        rx={CORNER}
        fill={TOKENS[cubeToken(card)].color}
      />
      <rect x={0} y={0} width={WHITE_W} height={CARD_H} rx={CORNER} fill="#fff" />
      <rect
        x={0}
        y={0}
        width={CARD_W}
        height={CARD_H}
        rx={CORNER}
        fill="none"
        stroke="#000"
        strokeWidth={BORDER_PX}
        vectorEffect="non-scaling-stroke"
      />

      <text x={TITLE_X} y={TITLE_BASELINE} fontFamily={FONT} fontSize={TITLE_SIZE} fill="#000">
        {lines.map((line, i) => (
          <tspan key={i} x={TITLE_X} dy={i === 0 ? 0 : TITLE_LINE}>
            {line}
          </tspan>
        ))}
      </text>

      {pointsHighFirst.map((points, i) => {
        const top = TRACK_TOP + i * trackStep;
        const bottom = top + TRACK_CUBE_H;
        return (
          <g key={i}>
            <polyline
              points={`${TRACK_X - 15},${bottom - 8} ${TRACK_X},${bottom + 1} ${TRACK_X + 15},${bottom - 8}`}
              fill="none"
              stroke="#000"
              strokeWidth={2.5}
              strokeLinejoin="round"
            />
            {i < cubesLeft && (
              <image
                href={CUBE.image}
                x={TRACK_X - TRACK_CUBE_W / 2}
                y={top}
                width={TRACK_CUBE_W}
                height={TRACK_CUBE_H}
              />
            )}
            <text
              x={TRACK_X}
              y={bottom + 18}
              textAnchor="middle"
              fontFamily={FONT}
              fontSize={18}
              fill="#000"
            >
              {points}
            </text>
          </g>
        );
      })}

      <Layout card={card} top={TITLE_BASELINE + (lines.length - 1) * TITLE_LINE + 10} />
    </svg>
  );
}
