import { mulberry } from './scene';

/**
 * A small mammal's brain, grown once from a seed, in two parts.
 *
 * Its wiring: a few thousand nerve cells, each a cell body, its dendrites
 * and one axon, laid out as the real ones are. Cortical cells stand side by
 * side in the shell of two smooth hemispheres and send their axons across
 * to the other side, down to the brainstem or into the middle of the brain;
 * the olfactory bulbs in front send a tract back along the underside; the
 * cerebellum behind is folded from side to side, its fibres running along
 * the folds; the brainstem tapers out behind into the cord.
 *
 * Its surface: the same shapes as a thin shell, so the whole outline is
 * there before a single cell is traced.
 *
 * The proportions are a rodent's seen from above: two bulbs in front, two
 * hemispheres a little wider together than they are long and widest two
 * thirds of the way back, parted by a cleft; a cerebellum most of their
 * width and under half their length, tucked against their backs.
 *
 * It is a drawing of how such a brain is organised, not anyone's data.
 *
 * Space: x is left to right, y is up, z runs from the cord (negative) to
 * the nose (positive). One unit is about a third of the brain's length.
 */

export type V = [number, number, number];

export const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V, s: number): V => [a[0] * s, a[1] * s, a[2] * s];
const len = (a: V) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: V): V => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const mix = (a: V, b: V, t: number): V => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
export const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

/** Floats per wire segment: both ends, how far each is from the cell body, and the cell. */
export const SEGMENT_FLOATS = 12;
/** Floats per cell body: where it is, and the cell. */
export const SOMA_FLOATS = 7;
/** Floats per corner of the shell: where it is, which way the surface faces, how bright it is, and a drawn line. */
export const SHELL_FLOATS = 8;

export interface Brain {
  /** ax ay az, bx by bz, da db, phase, hue, kind (0 dendrite, 1 axon), cell. */
  segments: Float32Array;
  segmentCount: number;
  /** x y z, phase, hue, cell, size. */
  somas: Float32Array;
  cellCount: number;
  /**
   * How many segments the first n cells have, for n from 1. The cells are
   * in no order of place, so the first half of them is the whole brain,
   * half as dense: a slow machine draws fewer.
   */
  segmentsThrough: Uint32Array;
  /** The surface, as triangles: x y z, the normal, its brightness, and how much of a drawn line (a fold) is there. */
  shell: Float32Array;
  shellCorners: number;
  /** The middle of the brain, which it turns about. */
  pivot: V;
}

/* The parts ------------------------------------------------------------------ */

const HEMI = {
  cx: 0.45,
  cy: 0.06,
  cz: 0.14,
  lat: 0.5,
  med: 0.335,
  up: 0.4,
  down: 0.36,
  rz: 0.84,
};
const BULB = { cx: 0.205, cy: -0.05, cz: 1.05, rx: 0.19, ry: 0.175, rz: 0.38 };
const CEREBELLUM = { cy: -0.03, cz: -0.9, rx: 0.68, ry: 0.33, rz: 0.4 };
const CORE = { cy: -0.13, cz: 0.0, rx: 0.33, ry: 0.24, rz: 0.56 };
/** How many folds run across the cerebellum, counted all the way round it. */
const FOLDS = 14;

/**
 * A point in one hemisphere: `u` is a direction from its middle (x positive
 * toward the side of the head), `rho` how far out along it, 1 at the
 * surface.
 *
 * The outer side is an egg, widest two thirds of the way back and narrower
 * toward the nose. The inner side is squarer: the top stays high almost to
 * the midline and then drops as a wall, so the two hemispheres lie side by
 * side with a narrow cleft between them. The wall runs straight to the
 * front and curves away at the back, leaving the notch the cerebellum sits
 * in.
 */
function hemi(side: number, u: V, rho: number): V {
  // Blunt behind: the back of a hemisphere is broad and round, not a point.
  const zn = (u[2] >= 0 ? u[2] : -(1 - Math.pow(1 + u[2], 1.7))) * rho;
  const taper = 1 - 0.36 * smooth((zn + 0.3) / 1.3);
  const tall = u[1] > 0 ? HEMI.up : HEMI.down;
  let lx: number;
  let ly: number;
  if (u[0] > 0) {
    lx = u[0] * rho * HEMI.lat * taper;
    ly = u[1] * rho * tall * taper;
  } else {
    const ring = Math.hypot(u[0], u[1]) || 1;
    const flat = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(zn), zn > 0 ? 5 : 2.4)));
    lx = -Math.sqrt(-u[0] / ring) * rho * HEMI.med * flat;
    ly = Math.sign(u[1]) * Math.sqrt(Math.abs(u[1]) / ring) * ring * rho * tall * taper;
  }
  return [side * (HEMI.cx + lx), HEMI.cy + ly, HEMI.cz + zn * HEMI.rz];
}

/** A point in one olfactory bulb, which narrows a little toward its tip. */
function bulb(side: number, u: V, rho: number): V {
  const zn = u[2] * rho;
  const narrow = 1 - 0.22 * smooth(zn);
  return [
    side * (BULB.cx + u[0] * rho * BULB.rx * narrow),
    BULB.cy + u[1] * rho * BULB.ry * narrow,
    BULB.cz + zn * BULB.rz,
  ];
}

/**
 * A point in the cerebellum: `x` across it (-1 to 1), `theta` around it
 * from the top (0) over the back (a quarter turn) and under, `rho` how far
 * out. Its surface is folded from side to side, as the real one is.
 */
function cerebellum(x: number, theta: number, rho: number): V {
  // Blunt at its two sides, so from above it is a band across the back, not a lens.
  const r = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(x), 3.4)));
  const fold = 1 + 0.075 * Math.cos(theta * FOLDS) * smooth(rho * 2 - 0.9);
  return [
    x * CEREBELLUM.rx * (0.55 + 0.45 * rho),
    CEREBELLUM.cy + r * Math.cos(theta) * CEREBELLUM.ry * rho * fold,
    CEREBELLUM.cz - r * Math.sin(theta) * CEREBELLUM.rz * rho * fold,
  ];
}

/** The brainstem's middle line, from under the hemispheres (0) out to the cord (1), and its radius there. */
function stem(t: number): { at: V; r: number } {
  const a: V = [0, -0.2, -0.4];
  const b: V = [0, -0.37, -1.05];
  const c: V = [0, -0.32, -2.05];
  const at = mix(mix(a, b, t), mix(b, c, t), t);
  return { at, r: 0.33 - 0.21 * Math.pow(t, 0.8) };
}

/* The shell ------------------------------------------------------------------ */

/**
 * The surface of one part as triangles, from a rule that gives a point for
 * two numbers (a across `na` steps, b across `nb`). Each corner carries the
 * way the surface faces there, turned to point away from `inside`, and what
 * `look` says of it: for the brain's shell, how bright it is there and how
 * much of a drawn line.
 */
export function sheet(
  out: number[],
  at: (a: number, b: number) => V,
  [a0, a1, na]: [number, number, number],
  [b0, b1, nb]: [number, number, number],
  inside: (a: number) => V,
  look: (p: V, n: V, a: number, b: number) => number[]
) {
  const pa = (i: number) => a0 + ((a1 - a0) * i) / na;
  const pb = (j: number) => b0 + ((b1 - b0) * j) / nb;
  const e = 0.004;
  const corner = (i: number, j: number) => {
    const a = pa(i);
    const b = pb(j);
    const p = at(a, b);
    let n = unit(cross(sub(at(a + e, b), at(a - e, b)), sub(at(a, b + e), at(a, b - e))));
    if (dot(n, sub(p, inside(a))) < 0) n = mul(n, -1);
    return [p[0], p[1], p[2], n[0], n[1], n[2], ...look(p, n, a, b)];
  };
  for (let i = 0; i < na; i++) {
    for (let j = 0; j < nb; j++) {
      const p00 = corner(i, j);
      const p10 = corner(i + 1, j);
      const p01 = corner(i, j + 1);
      const p11 = corner(i + 1, j + 1);
      out.push(...p00, ...p10, ...p11, ...p00, ...p11, ...p01);
    }
  }
}

function growShell(): Float32Array {
  const out: number[] = [];
  const ball = (beta: number, lambda: number): V => [
    Math.sin(beta) * Math.cos(lambda),
    Math.sin(beta) * Math.sin(lambda),
    Math.cos(beta),
  ];
  for (const side of [-1, 1]) {
    sheet(
      out,
      (beta, lambda) => hemi(side, ball(beta, lambda), 1),
      [0.03, Math.PI - 0.03, 34],
      [0, Math.PI * 2, 64],
      () => [side * HEMI.cx, HEMI.cy, HEMI.cz],
      // The walls of the cleft are left dark, so the cleft is, and a line
      // runs along each of its upper edges.
      (_, n) => {
        const inward = -n[0] * side;
        const edge = n[1] > 0 ? Math.exp(-Math.pow((inward - 0.5) / 0.2, 2)) : 0;
        return [1 - 0.9 * smooth((inward - 0.25) / 0.5), 0.8 * edge];
      }
    );
    sheet(
      out,
      (beta, lambda) => bulb(side, ball(beta, lambda), 1),
      [0.03, Math.PI - 0.03, 18],
      [0, Math.PI * 2, 30],
      () => [side * BULB.cx, BULB.cy, BULB.cz],
      (_, n) => [1 - 0.7 * smooth((-n[0] * side - 0.4) / 0.5), 0]
    );
  }
  sheet(
    out,
    (psi, theta) => cerebellum(Math.sin(psi), theta, 1),
    [-Math.PI / 2 + 0.04, Math.PI / 2 - 0.04, 26],
    [-Math.PI, Math.PI, 168],
    () => [0, CEREBELLUM.cy, CEREBELLUM.cz],
    // A line along the bottom of each fold, fading where the folds meet at the two sides.
    (_p, _n, psi, theta) => [
      1,
      Math.pow(Math.max(0, -Math.cos(theta * FOLDS)), 2.5) * (1 - Math.pow(Math.sin(psi), 6)),
    ]
  );
  sheet(
    out,
    (t, turn) => {
      const here = stem(t);
      return [
        here.at[0] + Math.cos(turn) * here.r,
        here.at[1] + Math.sin(turn) * here.r * 0.8,
        here.at[2],
      ];
    },
    [0.3, 1, 22],
    [0, Math.PI * 2, 22],
    (t) => stem(t).at,
    () => [1.5, 0]
  );
  return new Float32Array(out);
}

/* Growing the wiring --------------------------------------------------------- */

export function growBrain(seed: number, density: number): Brain {
  const random = mulberry(seed);
  const between = (a: number, b: number) => a + (b - a) * random();
  const sign = () => (random() < 0.5 ? -1 : 1);
  const direction = (): V => {
    // Even over the sphere.
    const z = between(-1, 1);
    const a = between(0, Math.PI * 2);
    const r = Math.sqrt(1 - z * z);
    return [r * Math.cos(a), r * Math.sin(a), z];
  };
  const nudge = (u: V, by: number): V => unit(add(u, mul(direction(), by)));

  let capacity = Math.round(190_000 * density);
  let segments = new Float32Array(capacity * SEGMENT_FLOATS);
  let segmentCount = 0;
  const somas: number[] = [];
  /** Where each cell's segments start. */
  const starts: number[] = [];
  let cell = -1;
  let phase = 0;
  let hue = 0;

  /**
   * When in the cycle a cell is traced: mostly its own moment, so traced
   * cells lie mixed through the whole brain among untraced ones, with a
   * loose pull toward its neighbours' so some patches fill sooner.
   */
  const phaseAt = (p: V) => {
    const patch =
      0.5 +
      0.25 * Math.sin(p[0] * 2.3 + p[2] * 1.7 + 1.1) * Math.cos(p[1] * 3.1 - p[2] * 1.1 - 0.4) +
      0.25 * Math.sin(p[2] * 2.9 + p[0] * 1.3 + 2.0);
    const v = 0.3 * patch + 0.7 * random();
    return v - Math.floor(v);
  };

  /** Starts a cell at `at`; what is emitted next belongs to it. */
  const begin = (at: V, size: number) => {
    cell += 1;
    starts.push(segmentCount);
    phase = phaseAt(at);
    // Each cell has a tracer hue of its own (0 to 4); the fraction is how light or dark it is.
    hue = Math.floor(random() * 5) + random() * 0.99;
    somas.push(at[0], at[1], at[2], phase, hue, cell, size);
  };

  /** Emits a run of points as wire, starting `from` along the cell; returns how far along each point is. */
  const emit = (points: V[], from: number, kind: number): number[] => {
    const far = [from];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const b = points[i];
      const d = far[i - 1] + len(sub(b, a));
      far.push(d);
      if (segmentCount >= capacity) {
        capacity = Math.round(capacity * 1.5);
        const grown = new Float32Array(capacity * SEGMENT_FLOATS);
        grown.set(segments);
        segments = grown;
      }
      segments.set(
        [a[0], a[1], a[2], b[0], b[1], b[2], far[i - 1], d, phase, hue, kind, cell],
        segmentCount * SEGMENT_FLOATS
      );
      segmentCount += 1;
    }
    return far;
  };

  /** A smooth run through `stops`, a point every `step`, with a slow wander of `sway`. */
  const run = (stops: V[], step: number, sway: number): V[] => {
    const out: V[] = [];
    const last = stops.length - 1;
    for (let i = 0; i < last; i++) {
      const p0 = stops[Math.max(0, i - 1)];
      const p1 = stops[i];
      const p2 = stops[i + 1];
      const p3 = stops[Math.min(last, i + 2)];
      const n = Math.max(2, Math.ceil(len(sub(p2, p1)) / step));
      for (let k = 0; k < n; k++) {
        const t = k / n;
        const t2 = t * t;
        const t3 = t2 * t;
        out.push(
          [0, 1, 2].map((c) => {
            return (
              0.5 *
              (2 * p1[c] +
                (p2[c] - p0[c]) * t +
                (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 +
                (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t3)
            );
          }) as V
        );
      }
    }
    out.push(stops[last]);
    if (sway > 0) {
      const f: V = [between(5, 11), between(5, 11), between(5, 11)];
      const o: V = [between(0, 6), between(0, 6), between(0, 6)];
      let s = 0;
      for (let i = 1; i < out.length - 1; i++) {
        s += step;
        const hold = Math.sin((Math.PI * i) / (out.length - 1));
        out[i] = [
          out[i][0] + Math.sin(o[0] + s * f[0]) * sway * hold,
          out[i][1] + Math.sin(o[1] + s * f[1]) * sway * hold,
          out[i][2] + Math.sin(o[2] + s * f[2]) * sway * hold,
        ];
      }
    }
    return out;
  };

  /** A short, wandering twig from `from` toward `toward`. */
  const twig = (from: V, toward: V, length: number, points: number, curl: number): V[] => {
    const out: V[] = [from];
    let dir = unit(toward);
    let at = from;
    for (let i = 0; i < points; i++) {
      dir = unit(add(dir, mul(direction(), curl)));
      at = add(at, mul(dir, length / points));
      out.push(at);
    }
    return out;
  };

  /**
   * A direction along the surface whose outward side is `out`, leaning in
   * or out by `lean`: twigs spread under the surface and do not poke
   * through it.
   */
  const along = (out: V, lean: number): V => {
    const d = direction();
    return unit(add(sub(d, mul(out, dot(d, out))), mul(out, lean)));
  };

  /** A spray of twigs where an axon ends and meets other cells. */
  const tuft = (at: V, toward: V, from: number, size: number, twigs: number) => {
    for (let i = 0; i < twigs; i++) {
      emit(
        twig(at, add(unit(toward), mul(direction(), 1.1)), size * between(0.6, 1.2), 3, 0.5),
        from,
        1
      );
    }
  };

  /* Cortex: cells standing in the shell of each hemisphere. */
  const cortical = Math.round(1250 * density);
  for (let i = 0; i < cortical; i++) {
    const side = sign();
    let u = direction();
    // No cortex where the hemisphere sits on the middle of the brain; less down the wall between the two.
    let tries = 0;
    while (
      tries++ < 12 &&
      ((u[1] < -0.42 && u[0] < 0.45) ||
        (u[0] < -0.2 && u[1] < 0.5 && random() < 0.7) ||
        u[1] < -0.86)
    ) {
      u = direction();
    }
    const depth = between(0.74, 0.93);
    const soma = hemi(side, u, depth);
    const top = hemi(side, u, 0.985);
    const out = unit(sub(top, soma));
    const kind = random();
    begin(soma, between(0.8, 1.25));

    // The dendrite that climbs to the surface, and the branches it spreads there.
    const climb = emit(run([soma, mix(soma, top, 0.5), top], 0.03, 0.006), 0, 0);
    const reach = climb[climb.length - 1];
    for (let k = 0; k < 2; k++) {
      emit(twig(top, along(out, -0.25), between(0.04, 0.075), 3, 0.14), reach, 0);
    }
    // The dendrites around the cell body.
    for (let k = 0; k < 3; k++) {
      emit(twig(soma, along(out, -0.5), between(0.045, 0.08), 3, 0.16), 0, 0);
    }

    // The axon: down into the white matter under the shell, then away.
    const white = hemi(side, u, between(0.56, 0.64));
    let stops: V[];
    let end: V;
    let toward: V;
    if (kind < 0.27) {
      // Across to the same place in the other hemisphere, under the floor of the cleft.
      const v = nudge(u, 0.18);
      const z = HEMI.cz + u[2] * 0.52 * HEMI.rz + between(-0.05, 0.05);
      const y = -0.04 + between(-0.04, 0.04);
      const inward = hemi(side, unit([u[0] - 0.9, u[1] - 0.2, u[2] * 0.8]), 0.5);
      const outward = hemi(-side, unit([v[0] - 0.9, v[1] - 0.2, v[2] * 0.8]), 0.5);
      end = hemi(-side, v, between(0.78, 0.9));
      toward = sub(hemi(-side, v, 1), end);
      stops = [
        soma,
        white,
        inward,
        [side * 0.07, y, z],
        [-side * 0.07, y, z],
        outward,
        hemi(-side, v, 0.6),
        end,
      ];
    } else if (kind < 0.47) {
      // Down through the middle to the brainstem and the cord; most cross over low down.
      const crosses = random() < 0.6 ? -1 : 1;
      const low = between(-1.2, -1.95);
      end = [side * crosses * between(0.02, 0.1), -0.36 + between(-0.05, 0.05), low];
      toward = [0, 0, -1];
      stops = [
        soma,
        white,
        [side * between(0.16, 0.3), -0.08 + between(-0.06, 0.06), 0.08 + u[2] * 0.3],
        [side * between(0.06, 0.2), -0.25 + between(-0.05, 0.05), -0.46],
        [side * between(0.03, 0.16), -0.35 + between(-0.05, 0.05), -1.0],
        end,
      ];
    } else if (kind < 0.7) {
      // Into the middle of the brain.
      end = [
        side * between(0.05, 0.27),
        CORE.cy + between(-0.13, 0.13),
        CORE.cz + between(-0.4, 0.4),
      ];
      toward = direction();
      stops = [soma, white, [side * between(0.22, 0.3), -0.06, 0.1 + u[2] * 0.36], end];
    } else {
      // Along under the shell to another patch of the same hemisphere.
      let v = nudge(u, between(0.5, 1.3));
      if (v[1] < -0.4 && v[0] < 0.45) v = unit([v[0], -v[1], v[2]]);
      end = hemi(side, v, between(0.78, 0.9));
      toward = sub(hemi(side, v, 1), end);
      stops = [
        soma,
        white,
        hemi(side, unit(mix(u, v, 0.35)), 0.58),
        hemi(side, unit(mix(u, v, 0.7)), 0.58),
        hemi(side, v, 0.62),
        end,
      ];
    }
    const axon = emit(run(stops, 0.05, 0.012), 0, 1);
    tuft(end, toward, axon[axon.length - 1], 0.07, 3);
  }

  /* The middle of the brain: relay cells whose axons fan up to the cortex. */
  const relay = Math.round(240 * density);
  for (let i = 0; i < relay; i++) {
    const side = sign();
    const soma: V = [
      side * between(0.03, 0.29),
      CORE.cy + between(-0.16, 0.14),
      CORE.cz + between(-0.45, 0.42),
    ];
    let u = direction();
    while (u[1] < -0.35 && u[0] < 0.45) u = direction();
    begin(soma, between(0.9, 1.3));
    for (let k = 0; k < 4; k++) emit(twig(soma, direction(), between(0.05, 0.09), 3, 0.5), 0, 0);
    const end = hemi(side, u, between(0.72, 0.86));
    const axon = emit(
      run(
        [
          soma,
          [
            side * between(0.24, 0.3),
            -0.05 + between(-0.03, 0.03),
            soma[2] * 0.5 + 0.1 + u[2] * 0.25,
          ],
          hemi(side, u, 0.56),
          end,
        ],
        0.05,
        0.012
      ),
      0,
      1
    );
    tuft(end, sub(hemi(side, u, 1), end), axon[axon.length - 1], 0.085, 4);
  }

  /* The olfactory bulbs: cells that gather smell at the surface and send a tract back. */
  const mitral = Math.round(230 * density);
  for (let i = 0; i < mitral; i++) {
    const side = sign();
    let u = direction();
    while (u[2] < -0.72) u = direction();
    const soma = bulb(side, u, between(0.58, 0.74));
    const top = bulb(side, u, 0.94);
    begin(soma, between(0.85, 1.2));
    const climb = emit(run([soma, top], 0.03, 0.004), 0, 0);
    // A small ball of twigs at the surface, where the nose's nerves arrive.
    for (let k = 0; k < 4; k++) {
      emit(twig(top, direction(), between(0.03, 0.05), 3, 0.9), climb[climb.length - 1], 0);
    }
    for (let k = 0; k < 2; k++) {
      emit(twig(soma, cross(unit(sub(top, soma)), direction()), between(0.07, 0.12), 3, 0.3), 0, 0);
    }
    if (random() < 0.7) {
      const back = between(0, 1);
      const end = hemi(
        side,
        unit([between(0.5, 0.75), -0.8, 0.25 - back * 0.75]),
        between(0.86, 0.96)
      );
      const axon = emit(
        run(
          [
            soma,
            bulb(side, nudge([0.35, -0.5, -0.8], 0.25), 0.92),
            hemi(side, nudge([0.42, -0.72, 0.8], 0.14), between(0.95, 1)),
            hemi(side, nudge([0.6, -0.8, 0.45], 0.14), between(0.94, 1)),
            end,
          ],
          0.05,
          0.01
        ),
        0,
        1
      );
      tuft(end, direction(), axon[axon.length - 1], 0.06, 3);
    }
  }

  /* The cerebellum: flat fans standing in rows, and fibres running along the folds. */
  const fans = Math.round(400 * density);
  for (let i = 0; i < fans; i++) {
    const x = between(-0.93, 0.93);
    // Mostly over the top, which is the side that is seen.
    const theta = between(-1.5, 1.9);
    const soma = cerebellum(x, theta, 0.8);
    begin(soma, between(0.95, 1.35));
    const trunk = emit(run([soma, cerebellum(x, theta, 0.86)], 0.025, 0), 0, 0);
    const base = trunk[trunk.length - 1];
    const stalk = cerebellum(x, theta, 0.86);
    const spread = between(0.1, 0.16);
    for (let k = -2; k <= 2; k++) {
      const off = (k / 2) * spread;
      const mid = cerebellum(x + between(-0.006, 0.006), theta + off * 0.6, 0.93);
      const tip = cerebellum(x + between(-0.006, 0.006), theta + off, between(0.975, 0.995));
      const limb = emit(run([stalk, mid, tip], 0.028, 0), base, 0);
      const fork = cerebellum(x, theta + off + (random() < 0.5 ? -1 : 1) * spread * 0.22, 0.975);
      emit([mid, mix(mid, fork, 0.55), fork], limb[Math.floor(limb.length / 2)], 0);
    }
    const deep: V = [
      Math.sign(x || 1) * between(0.1, 0.3),
      -0.04 + between(-0.05, 0.05),
      CEREBELLUM.cz + between(-0.06, 0.1),
    ];
    const axon = emit(run([soma, cerebellum(x, theta, 0.6), deep], 0.05, 0.01), 0, 1);
    tuft(deep, direction(), axon[axon.length - 1], 0.05, 2);
  }
  const grains = Math.round(120 * density);
  for (let i = 0; i < grains; i++) {
    const x = between(-0.85, 0.85);
    const theta = between(-1.5, 1.9);
    const soma = cerebellum(x, theta, between(0.62, 0.72));
    begin(soma, 0.7);
    const height = between(0.9, 0.97);
    const rise = emit(run([soma, cerebellum(x, theta, height)], 0.03, 0.003), 0, 1);
    const from = rise[rise.length - 1];
    for (const way of [-1, 1]) {
      const reach = between(0.14, 0.34);
      const line: V[] = [];
      for (let k = 0; k <= 9; k++) {
        const xx = Math.max(-0.97, Math.min(0.97, x + (way * reach * k) / 9));
        line.push(cerebellum(xx, theta, height));
      }
      emit(line, from, 1);
    }
  }

  /* The brainstem and the cord: cells along it, their axons running up and down. */
  const stemCells = Math.round(250 * density);
  for (let i = 0; i < stemCells; i++) {
    const t = Math.pow(random(), 1.1) * 0.9;
    const here = stem(t);
    const off = mul(
      unit([between(-1, 1), between(-0.8, 0.8), 0]),
      here.r * Math.sqrt(random()) * 0.9
    );
    const soma = add(here.at, off);
    begin(soma, between(0.9, 1.3));
    for (let k = 0; k < 4; k++) {
      emit(
        twig(
          soma,
          [between(-1, 1), between(-1, 1), between(-0.3, 0.3)],
          between(0.05, 0.1),
          3,
          0.4
        ),
        0,
        0
      );
    }
    const way = random();
    let stops: V[];
    let end: V;
    if (way < 0.3) {
      // Up into the cerebellum.
      const x = between(-0.8, 0.8);
      const theta = between(-1.3, 1.8);
      end = cerebellum(x, theta, between(0.55, 0.7));
      stops = [soma, [Math.sign(x || 1) * 0.34, -0.14, CEREBELLUM.cz + 0.16], end];
    } else if (way < 0.55) {
      // Up into the middle of the brain.
      const side = Math.sign(soma[0] || 1);
      end = [
        side * between(0.04, 0.26),
        CORE.cy + between(-0.12, 0.1),
        CORE.cz + between(-0.4, 0.3),
      ];
      stops = [soma, mix(soma, end, 0.5), end];
    } else {
      // Down the cord.
      const far = stem(Math.min(1, t + between(0.25, 0.6)));
      end = add(far.at, mul(unit([between(-1, 1), between(-0.8, 0.8), 0]), far.r * 0.7));
      stops = [soma, mix(soma, end, 0.5), end];
    }
    const axon = emit(run(stops, 0.05, 0.012), 0, 1);
    tuft(end, direction(), axon[axon.length - 1], 0.06, 3);
  }

  // Deal the cells out in no order of place, each keeping its own wire together.
  const cellCount = cell + 1;
  starts.push(segmentCount);
  const order = Array.from({ length: cellCount }, (_, i) => i);
  for (let i = cellCount - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const dealt = new Float32Array(segmentCount * SEGMENT_FLOATS);
  const bodies = new Float32Array(cellCount * SOMA_FLOATS);
  const segmentsThrough = new Uint32Array(cellCount);
  let at = 0;
  order.forEach((from, to) => {
    const wire = segments.subarray(
      starts[from] * SEGMENT_FLOATS,
      starts[from + 1] * SEGMENT_FLOATS
    );
    dealt.set(wire, at * SEGMENT_FLOATS);
    const count = starts[from + 1] - starts[from];
    for (let k = 0; k < count; k++) dealt[(at + k) * SEGMENT_FLOATS + 11] = to;
    at += count;
    segmentsThrough[to] = at;
    for (let k = 0; k < SOMA_FLOATS; k++) {
      bodies[to * SOMA_FLOATS + k] = somas[from * SOMA_FLOATS + k];
    }
    bodies[to * SOMA_FLOATS + 5] = to;
  });

  const shell = growShell();
  return {
    segments: dealt,
    segmentCount,
    somas: bodies,
    cellCount,
    segmentsThrough,
    shell,
    shellCorners: shell.length / SHELL_FLOATS,
    pivot: [0, 0.02, 0],
  };
}
