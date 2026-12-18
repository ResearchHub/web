import { paint } from './paint';
import type { HeroOptions } from './scene';

// A schematic side view, like the small figures in the seven steps.
// Fixed routes let the pointer select a connection without moving the map.
const routes = [
  {
    path: new Path2D('M-142 23 C-115 18 -106 -14 -75 -18 S-28 -8 1 -44 S50 -63 76 -48'),
    nodes: [
      [-142, 23],
      [-75, -18],
      [1, -44],
      [76, -48],
    ],
  },
  {
    path: new Path2D('M-104 -21 C-81 -61 -30 -92 16 -75 S46 -21 92 -9 Q119 -3 136 23'),
    nodes: [
      [-104, -21],
      [16, -75],
      [92, -9],
      [136, 23],
    ],
  },
  {
    path: new Path2D('M-75 38 C-55 20 -53 -14 -16 -20 S46 33 84 20 Q108 11 126 8'),
    nodes: [
      [-75, 38],
      [-16, -20],
      [84, 20],
      [126, 8],
    ],
  },
  {
    path: new Path2D('M-44 -67 C-55 -30 -22 30 15 39 Q46 47 62 27 Q77 10 84 -18'),
    nodes: [
      [-44, -67],
      [15, 39],
      [84, -18],
    ],
  },
  {
    path: new Path2D('M-116 21 Q-84 -3 -49 17 C2 51 19 -17 49 -6 S73 43 103 48 Q126 55 135 90'),
    nodes: [
      [-116, 21],
      [-49, 17],
      [49, -6],
      [103, 48],
      [135, 90],
    ],
  },
  {
    path: new Path2D('M-86 -43 Q-53 -49 -40 -22 C-17 26 22 -12 28 -43 Q34 -64 56 -56'),
    nodes: [
      [-86, -43],
      [-40, -22],
      [28, -43],
      [56, -56],
    ],
  },
];

const outline = new Path2D(
  'M-132 1 C-123 -40 -62 -103 8 -99 Q79 -97 100 -37 C156 -40 179 20 135 48 L157 97 Q144 110 123 106 Q106 67 61 61 Q-11 81 -95 52 C-118 40 -147 59 -158 32 Q-164 6 -132 1Z'
);

export function nearestRoute(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.resetTransform();
  let best = 0;
  for (const width of [12, 30, 66, 128, 220]) {
    ctx.lineWidth = width;
    best = routes.findIndex(({ path }) => ctx.isPointInStroke(path, x, y));
    if (best >= 0) break;
  }
  ctx.restore();
  return Math.max(0, best);
}

export function drawWiring(
  ctx: CanvasRenderingContext2D,
  colors: HeroOptions,
  route: number,
  progress: number,
  scan?: number
) {
  const { ink2: blue, text, ground2: white, accent } = colors;
  const { line, fill, stroke, ellipse, light } = paint(ctx);
  fill(outline, line(0, -95, 0, 108, white, blue + '28', blue + '85'));
  stroke(outline, line(0, -100, 0, 96, blue, text), 4);
  stroke(
    'M100 -37 Q104 25 61 61 M-132 1 Q-116 12 -116 44 M116 -23 Q120 19 94 37 M132 -16 Q142 10 119 30',
    blue + '88',
    3
  );
  stroke('M-107 -32 Q-44 -110 31 -90', white, 5);
  const active = routes[route % routes.length];
  for (const { path, nodes } of routes) {
    stroke(path, blue + 'a9', 3.5);
    for (const [x, y] of nodes) {
      fill(ellipse(x, y, 4.8), blue);
      fill(ellipse(x, y, 1.8), white);
    }
  }
  ctx.save();
  if (scan != null) {
    ctx.beginPath();
    ctx.rect(-190, -125, 190 + scan, 255);
    ctx.clip();
    for (const { path } of routes) stroke(path, accent, 4);
  } else {
    const { path } = active;
    stroke(path, accent + '35', 16);
    ctx.setLineDash([Math.max(2, progress * 396), 500]);
    stroke(path, white, 10);
    stroke(path, accent, 6.5);
  }
  ctx.restore();
  for (const wire of routes) {
    for (const [x, y] of wire.nodes) {
      const traced = scan == null ? wire === active : x < scan;
      if (!traced) continue;
      fill(ellipse(x, y, 14), light(x, y, 14, accent, accent + '00'));
      fill(ellipse(x, y, 7.5), accent);
      fill(ellipse(x, y, 3), white);
    }
  }
}
