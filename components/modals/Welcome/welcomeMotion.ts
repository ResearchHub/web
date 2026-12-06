import { STACK } from './WelcomePlates';

/**
 * Motion for the parts of a welcome picture that CSS cannot time on its own.
 *
 * A tool (the pen, the loupe) follows tracks of eased keys through springs: its position
 * is stiff, its swing is softer and its tilt is the loosest, so it leads on an arc, the
 * tilt trails, and it settles. In Fund, coins leave their stack for the flask and the
 * update card flies back and lands.
 */

type Ease = 'io' | 's' | 'lin';
type Key = [time: number, value: number, ease?: Ease];
type Track = Key[];

const EASE: Record<Ease, (u: number) => number> = {
  io: (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
  s: (u) => 0.5 - 0.5 * Math.cos(Math.PI * u),
  lin: (u) => u,
};

function sample(keys: Track, t: number): number {
  if (t <= keys[0][0]) return keys[0][1];
  for (let k = 1; k < keys.length; k++) {
    const [t1, v1, ease] = keys[k];
    if (t <= t1) {
      const [t0, v0] = keys[k - 1];
      return v0 + (v1 - v0) * EASE[ease ?? 'io']((t - t0) / (t1 - t0 || 1));
    }
  }
  return keys[keys.length - 1][1];
}

const DEG = Math.PI / 180;
const rotate = (x: number, y: number, degrees: number): [number, number] => {
  const c = Math.cos(degrees * DEG);
  const s = Math.sin(degrees * DEG);
  return [x * c - y * s, x * s + y * c];
};

/** tx, ty: where the tool's working point goes. swing: the tool's angle. tilt: extra angle at the grip. */
type ToolParam = 'tx' | 'ty' | 'swing' | 'tilt';
const TOOL_PARAMS: ToolParam[] = ['tx', 'ty', 'swing', 'tilt'];
/** [stiffness, damping ratio] per parameter. */
const SPRING: Record<ToolParam, [number, number]> = {
  tx: [230, 0.82],
  ty: [230, 0.82],
  swing: [95, 0.7],
  tilt: [120, 0.5],
};
const TOOL_SCALE = 1.15;

interface ToolAct {
  /** Seconds until the move is over. */
  end: number;
  /** The moment shown when nothing may move. Defaults to `end`. */
  still?: number;
  /** -1 mirrors the tool, so it works from the right. */
  dir: 1 | -1;
  /** The tool's working point in its own frame: the pen's tip, the lens centre. */
  at: [number, number];
  tracks: Record<ToolParam, Track>;
  /** Times during which the working point trembles, as handwriting does. */
  writing?: [number, number][];
}

const PEN: ToolAct = {
  end: 3.8,
  dir: 1,
  at: [34, 10],
  tracks: {
    tx: [
      [0, 84],
      [0.5, 82],
      [0.6, 82],
      [1.22, 128, 'lin'],
      [1.56, 82],
      [1.95, 109.6, 'lin'],
      [2.5, 86],
    ],
    ty: [
      [0, 140],
      [0.5, 102],
      [0.6, 102],
      [1.22, 102, 'lin'],
      [1.56, 114],
      [1.95, 114, 'lin'],
      [2.5, 142],
    ],
    swing: [
      [0, -12],
      [0.5, -4],
      [1.22, 7],
      [1.56, -4],
      [1.95, 3],
      [2.5, -12],
    ],
    tilt: [
      [0, 0],
      [0.5, -5],
      [1.22, 4],
      [1.56, -5],
      [2.5, 0],
    ],
  },
  writing: [
    [0.6, 1.22],
    [1.56, 1.95],
  ],
};

const LOUPE: ToolAct = {
  end: 3.4,
  still: 1.45,
  dir: -1,
  at: [50, 0],
  tracks: {
    tx: [
      [0, 138],
      [0.6, 104],
      [1.38, 104, 's'],
      [1.75, 98],
      [2.2, 98],
      [3.0, 134],
    ],
    ty: [
      [0, 128],
      [0.6, 62],
      [1.38, 104, 's'],
      [1.75, 118],
      [2.2, 118],
      [3.0, 126],
    ],
    swing: [
      [0, 46],
      [0.6, 34],
      [1.38, 40],
      [2.2, 42],
      [3.0, 48],
    ],
    tilt: [
      [0, 0],
      [0.6, -6],
      [1.38, 4],
      [3.0, 0],
    ],
  },
};

const FUND = {
  end: 5,
  /** When each coin leaves the stack, top coin first. */
  release: [0.35, 0.6, 0.85],
  flight: 0.7,
  /** The update card: leaves the chart, lands on the bench. */
  card: [2.35, 3.3] as const,
  mouth: [132, 58] as const,
  chart: [172, 40] as const,
  landing: [50, 127] as const,
};

/** Drives one picture's moving parts. Every method is safe to call at any time. */
export interface PlateMotion {
  /** Starts the step's motion from the beginning. */
  play(): void;
  /** Shows the first frame. */
  reset(): void;
  /** Shows the last frame (a step that has already played). */
  finish(): void;
  /** Shows the frame to hold when motion is reduced. */
  still(): void;
  /** Stops the clock; call when the picture unmounts. */
  stop(): void;
}

type Values = Record<ToolParam, number>;

function toolMotion(svg: SVGSVGElement, act: ToolAct): PlateMotion {
  const tool = svg.querySelector<SVGGElement>('[data-tool]');
  const grip = svg.querySelector<SVGGElement>('[data-tool-tilt]');

  const target = (t: number): Values => {
    const values = {} as Values;
    for (const p of TOOL_PARAMS) values[p] = sample(act.tracks[p], t);
    if (act.writing?.some(([from, to]) => t > from && t < to)) values.ty += Math.sin(t * 50) * 1.3;
    return values;
  };

  let current = target(0);
  let velocity: Values = { tx: 0, ty: 0, swing: 0, tilt: 0 };
  let frame = 0;
  let startedAt = 0;
  let lastTick = 0;

  const render = () => {
    if (!tool || !grip) return;
    // The working point follows the target, so the grip sits back along the tool from it.
    const [ax, ay] = rotate(act.at[0], act.at[1], current.tilt);
    const [dx, dy] = rotate(ax * TOOL_SCALE * act.dir, ay * TOOL_SCALE, current.swing);
    tool.setAttribute(
      'transform',
      `translate(${(current.tx - dx).toFixed(2)} ${(current.ty - dy).toFixed(2)}) rotate(${current.swing.toFixed(2)}) scale(${TOOL_SCALE * act.dir} ${TOOL_SCALE})`
    );
    grip.setAttribute('transform', `rotate(${current.tilt.toFixed(2)})`);
  };

  const halt = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  };
  const snap = (t: number) => {
    halt();
    current = target(t);
    velocity = { tx: 0, ty: 0, swing: 0, tilt: 0 };
    render();
  };

  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - (lastTick || now)) / 1000);
    lastTick = now;
    const t = (now - startedAt) / 1000;
    const goal = target(t);
    const steps = Math.max(1, Math.round(dt * 240));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      for (const p of TOOL_PARAMS) {
        const [stiffness, ratio] = SPRING[p];
        const damping = 2 * ratio * Math.sqrt(stiffness);
        velocity[p] += (stiffness * (goal[p] - current[p]) - damping * velocity[p]) * h;
        current[p] += velocity[p] * h;
      }
    }
    render();
    // Keep going a little past the end, so the springs come to rest.
    frame = t > act.end + 1.2 || !svg.isConnected ? 0 : requestAnimationFrame(tick);
  };

  render();
  return {
    play() {
      halt();
      startedAt = performance.now();
      lastTick = 0;
      frame = requestAnimationFrame(tick);
    },
    reset: () => snap(0),
    finish: () => snap(act.end),
    still: () => snap(act.still ?? act.end),
    stop: halt,
  };
}

function fundMotion(svg: SVGSVGElement): PlateMotion {
  const coins = [...svg.querySelectorAll<SVGGElement>('[data-coin]')];
  const discs = [...svg.querySelectorAll<SVGGElement>('[data-disc]')];
  const card = svg.querySelector<SVGGElement>('[data-card]');
  let frame = 0;
  let startedAt = 0;

  const render = (t: number) => {
    coins.forEach((coin, k) => {
      // The stack is drawn bottom coin first; the top one leaves first.
      const disc = discs[discs.length - 1 - k];
      const release = FUND.release[k];
      if (disc) disc.style.opacity = t < release ? '1' : '0';
      if (t < release) {
        coin.style.opacity = '0';
        return;
      }
      const from = [STACK.x, STACK.top - (discs.length - 1 - k) * STACK.step - 3];
      const u = Math.min(1, (t - release) / FUND.flight);
      const e = EASE.s(u);
      const x = from[0] + (FUND.mouth[0] - from[0]) * e;
      let y = from[1] + (FUND.mouth[1] - from[1]) * e - 30 * 4 * u * (1 - u);
      let opacity = 1;
      let scale = 0.5 + 0.26 * Math.min(1, u * 4);
      if (u >= 1) {
        // Past the mouth of the flask: drop in and dissolve.
        const v = Math.min(1, (t - release - FUND.flight) / 0.32);
        y = FUND.mouth[1] + v * 34;
        opacity = 1 - v;
        scale = 0.76 - 0.2 * v;
      }
      coin.style.opacity = String(Math.max(0, opacity));
      coin.setAttribute(
        'transform',
        `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${scale.toFixed(3)})`
      );
    });

    if (!card) return;
    const [leaves, lands] = FUND.card;
    if (t < leaves) {
      card.style.opacity = '0';
      return;
    }
    let [x, y] = FUND.landing;
    let scale = 1.25;
    let angle = -7;
    if (t < lands) {
      const u = (t - leaves) / (lands - leaves);
      const e = EASE.io(u);
      x = FUND.chart[0] + (FUND.landing[0] - FUND.chart[0]) * e;
      y = FUND.chart[1] + (FUND.landing[1] - FUND.chart[1]) * e - 22 * 4 * u * (1 - u);
      scale = 0.8 + 0.45 * e;
      angle = 6 - 13 * e;
    } else {
      // A small bounce as it lands.
      const since = t - lands;
      const decay = Math.exp(-5.5 * since);
      y -= 3.2 * decay * Math.sin(15 * since);
      angle += 4 * decay * Math.sin(11 * since);
    }
    card.style.opacity = String(Math.min(1, (t - leaves) / 0.25));
    card.setAttribute(
      'transform',
      `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${angle.toFixed(2)}) scale(${scale.toFixed(3)})`
    );
  };

  const halt = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  };
  const snap = (t: number) => {
    halt();
    render(t);
  };
  const tick = (now: number) => {
    const t = (now - startedAt) / 1000;
    render(t);
    frame = t > FUND.end || !svg.isConnected ? 0 : requestAnimationFrame(tick);
  };

  render(0);
  return {
    play() {
      halt();
      startedAt = performance.now();
      frame = requestAnimationFrame(tick);
    },
    reset: () => snap(0),
    finish: () => snap(FUND.end),
    still: () => snap(FUND.end),
    stop: halt,
  };
}

const NO_MOTION: PlateMotion = {
  play() {},
  reset() {},
  finish() {},
  still() {},
  stop() {},
};

/** The motion for a step's picture (0 Ask, 1 Propose, 2 Review, 3 Fund). */
export function createPlateMotion(svg: SVGSVGElement, step: number): PlateMotion {
  if (step === 1) return toolMotion(svg, PEN);
  if (step === 2) return toolMotion(svg, LOUPE);
  if (step === 3) return fundMotion(svg);
  return NO_MOTION;
}
