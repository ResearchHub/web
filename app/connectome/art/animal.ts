import { add, cross, mul, sheet, smooth, unit, type V } from './brain';
import { mulberry } from './scene';

/**
 * The animal the brain belongs to: a shrew, in the brain's own space, so
 * the brain lies where it does in life: behind the eyes, between the ears,
 * with the long snout running out in front of the olfactory bulbs.
 *
 * It is a thin skin, drawn as glass: a long pointed snout with a small
 * round nose, whiskers fanning from its sides, two small eyes, two round
 * ears, the neck, and the shoulders fading out behind. One form of it
 * (`whole`) goes on: the body, curving a little to one side, four small
 * feet and a slender tail curling round. The proportions are a shrew's (the
 * snout as long again as the brain, the eyes very small, the head a third
 * of the body), not any one animal's measurements.
 *
 * Space: x is left to right, y is up, z runs from the tail (negative) to
 * the nose (positive), as for the brain.
 */

/** Floats per corner of the skin: where it is, which way it faces, how bright, how much of a drawn line, how filled. */
export const SKIN_FLOATS = 9;
/** Floats per whisker segment: both ends, and how bright each is. */
export const HAIR_FLOATS = 8;

/** Which animal is grown: each of the hero's views has the one that suits where it is seen from. */
export interface AnimalForm {
  /** The whole animal, with its feet and tail; otherwise its head and shoulders, fading out behind. */
  whole: boolean;
  /**
   * The right ear (the left mirrors it): how far round from the top of the
   * head it is rooted, which way it stands out, which way its cup faces,
   * and its size. Seen from above the ears are laid a little back, their
   * cups upward; from the side or the front they stand, their cups toward
   * the reader.
   */
  ear: { around: number; out: V; faces: V; size: number };
  /** How far round from the top of the head the eyes sit, and how large they are. */
  eyeAround: number;
  eyeSize: number;
  /** A small round nose at the tip of the snout, for a view that looks at the face. */
  nose: boolean;
  /**
   * For a view from the animal's right side: the line of its mouth along
   * the snout, and only the near eye (the far one would show through the
   * glass as a second dot beside it).
   */
  profile: boolean;
}

/** The head and shoulders, as they are seen from above. */
export const HEAD: AnimalForm = {
  whole: false,
  ear: { around: 0.95, out: [0.78, 0.32, -0.54], faces: [0.15, 0.85, 0.5], size: 1 },
  eyeAround: 0.72,
  eyeSize: 0.043,
  nose: false,
  profile: false,
};

export interface Animal {
  skin: Float32Array;
  skinCorners: number;
  hairs: Float32Array;
  hairCount: number;
  /** The tip of the nose, for turning it toward the pointer. */
  nose: V;
  /** The points that must stay in view: the tip of the nose and the rims of the ears. */
  reach: V[];
  /** The rest of its outline: the head and, for the whole animal, the body, the feet and the tail. */
  outline: V[];
  /** The back of the head, on its middle line, where the neck begins. */
  nape: V;
}

/** Where the nose ends. */
const TIP = 3.05;
/** How far back from the tip the skin is drawn; it has faded out well before. */
const LENGTH = 7.6;
/** The nose is rounded off over this much of the snout. */
const CAP = 0.15;
/** How far along the eyes sit, just ahead of the olfactory bulbs, and the ears, beside the back of the hemispheres. */
const EYE_Z = 1.62;
const EAR_Z = -0.62;

/** The whole animal: where its back begins to curve, where its rump ends and how round that is, and its tail. */
const NECK = 4.6;
const END = 12.6;
const RUMP = 1.7;
const TAIL = 5.8;
const TAIL_ROOT = END - 0.5;
/** How far the body curves to its right from neck to rump, and how far further the tail curls. */
const BEND = 0.75;
const CURL = 2.5;
/** The height its feet and tail lie at. */
const FLOOR = -1.16;

/**
 * The body's outline, from the tip of the nose back: how far back, its half
 * width there, and the heights of its top and its underside.
 */
const STATIONS: [number, number, number, number][] = [
  [0.0, 0.12, -0.24, -0.45],
  [0.25, 0.165, -0.17, -0.5],
  [0.6, 0.24, -0.07, -0.58],
  [1.0, 0.36, 0.07, -0.67],
  [1.4, 0.53, 0.23, -0.76],
  [1.8, 0.74, 0.39, -0.85],
  [2.2, 0.93, 0.51, -0.91],
  [2.6, 1.08, 0.6, -0.95],
  [3.05, 1.19, 0.66, -0.98],
  [3.5, 1.22, 0.65, -0.98],
  [4.0, 1.17, 0.61, -0.97],
  [4.5, 1.1, 0.56, -0.98],
  [5.0, 1.15, 0.59, -1.04],
  [5.6, 1.32, 0.7, -1.13],
  [6.4, 1.47, 0.8, -1.2],
  [7.6, 1.52, 0.84, -1.2],
];

/** The same, carried on to the rump for the whole animal. */
const WHOLE_STATIONS: [number, number, number, number][] = [
  ...STATIONS,
  [8.6, 1.72, 0.95, -1.21],
  [9.6, 1.9, 1.04, -1.22],
  [10.6, 1.98, 1.06, -1.22],
  [11.6, 1.9, 1.0, -1.2],
  [END, 1.7, 0.9, -1.18],
];

/** A smooth curve through `values` at `keys`. */
function through(keys: number[], values: number[]): (x: number) => number {
  const n = keys.length;
  const slope = values.map((_, i) => {
    const a = Math.max(0, i - 1);
    const b = Math.min(n - 1, i + 1);
    return (values[b] - values[a]) / (keys[b] - keys[a]);
  });
  return (x) => {
    if (x <= keys[0]) return values[0];
    if (x >= keys[n - 1]) return values[n - 1];
    let i = 0;
    while (keys[i + 1] < x) i++;
    const h = keys[i + 1] - keys[i];
    const t = (x - keys[i]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * values[i] +
      (t3 - 2 * t2 + t) * h * slope[i] +
      (-2 * t3 + 3 * t2) * values[i + 1] +
      (t3 - t2) * h * slope[i + 1]
    );
  };
}

/** Where the animal's middle line is `back` from the tip of its nose, and which way it has turned by there. */
interface Spine {
  x: number;
  z: number;
  cos: number;
  sin: number;
}

/**
 * The whole animal's middle line: straight through the head, curving to
 * its right down the back, and curling on round through the tail.
 */
function curvedSpine(): (back: number) => Spine {
  const step = 0.01;
  const count = Math.ceil((TAIL_ROOT + TAIL) / step) + 2;
  const xs = new Float32Array(count);
  const zs = new Float32Array(count);
  const angleAt = (back: number) =>
    back <= NECK
      ? 0
      : BEND * smooth((back - NECK) / (END - NECK)) +
        CURL * Math.pow(Math.max(0, back - TAIL_ROOT) / TAIL, 1.15);
  let x = 0;
  let z = TIP;
  for (let i = 0; i < count; i++) {
    xs[i] = x;
    zs[i] = z;
    const angle = angleAt((i + 0.5) * step);
    x += Math.sin(angle) * step;
    z -= Math.cos(angle) * step;
  }
  return (back) => {
    const at = Math.min(count - 2, Math.max(0, back / step));
    const i = Math.floor(at);
    const t = at - i;
    const angle = angleAt(back);
    return {
      x: xs[i] + (xs[i + 1] - xs[i]) * t,
      z: zs[i] + (zs[i + 1] - zs[i]) * t,
      cos: Math.cos(angle),
      sin: Math.sin(angle),
    };
  };
}

/** The body's shape: its cross-sections, laid along its middle line. */
function bodyOf(whole: boolean) {
  const stations = whole ? WHOLE_STATIONS : STATIONS;
  const backs = stations.map((s) => s[0]);
  const halfWidth = through(
    backs,
    stations.map((s) => s[1])
  );
  const topAt = through(
    backs,
    stations.map((s) => s[2])
  );
  const undersideAt = through(
    backs,
    stations.map((s) => s[3])
  );
  const spine = whole ? curvedSpine() : null;

  /** The cross-section `back` from the tip of the nose: its middle height and its two half-sizes. */
  const section = (back: number): { mid: number; wide: number; tall: number } => {
    let cap = back < CAP ? Math.sqrt(1 - Math.pow(1 - back / CAP, 2)) : 1;
    // The whole animal ends in a round rump.
    if (whole && back > END - RUMP) {
      cap = Math.sqrt(Math.max(0, 1 - Math.pow((back - (END - RUMP)) / RUMP, 2)));
    }
    const top = topAt(back);
    const under = undersideAt(back);
    return {
      mid: (top + under) / 2,
      wide: halfWidth(back) * cap,
      tall: ((top - under) / 2) * cap,
    };
  };

  /** A point of the skin: `back` from the tip of the nose, `around` from the top (0) over the right side. */
  const skinAt = (back: number, around: number): V => {
    const { mid, wide, tall } = section(back);
    if (!spine) return [wide * Math.sin(around), mid + tall * Math.cos(around), TIP - back];
    const s = spine(back);
    const out = wide * Math.sin(around);
    return [s.x + s.cos * out, mid + tall * Math.cos(around), s.z + s.sin * out];
  };

  /** The middle of the body `back` from the tip of the nose. */
  const middle = (back: number): V => {
    const { mid } = section(back);
    if (!spine) return [0, mid, TIP - back];
    const s = spine(back);
    return [s.x, mid, s.z];
  };

  /** How far outside the head a point is: below 1 inside it, 1 on the skin. The head is straight in every form. */
  const outside = (p: V): number => {
    const { mid, wide, tall } = section(TIP - p[2]);
    return Math.hypot(p[0] / wide, (p[1] - mid) / tall);
  };

  return { section, skinAt, middle, outside, topAt, spine };
}

export function growAnimal(seed: number, form: AnimalForm = HEAD): Animal {
  const random = mulberry(seed);
  const between = (a: number, b: number) => a + (b - a) * random();
  const skin: number[] = [];
  const { section, skinAt, middle, outside, topAt, spine } = bodyOf(form.whole);
  const length = form.whole ? END : LENGTH;

  /* The head, the neck and the shoulders (and, for the whole animal, the body): one skin. */
  sheet(
    skin,
    (u, around) => skinAt(length * Math.pow(u, 1.5), around),
    [0.004, 1, form.whole ? 170 : 110],
    [0, Math.PI * 2, 64],
    (u) => middle(length * Math.pow(u, 1.5)),
    form.whole
      ? // The body a little fainter than the head, so the head leads, and gone at the very end of the
        // rump, where the skin closes to a point; the very tip, the nose itself, a little lit.
        (_p, _n, u) => {
          const back = length * Math.pow(u, 1.5);
          return [
            (1 - 0.3 * smooth((back - 4.6) / 5)) * smooth((END - back) / 0.28),
            0,
            0.2 * (1 - smooth(back / 0.2)),
          ];
        }
      : // Fading out over the shoulders; the very tip, the nose itself, a little lit.
        (p) => [smooth((p[2] + 3.7) / 1.9), 0, 0.2 * (1 - smooth((TIP - p[2]) / 0.2))]
  );

  const ball = (beta: number, lambda: number): V => [
    Math.sin(beta) * Math.cos(lambda),
    Math.sin(beta) * Math.sin(lambda),
    Math.cos(beta),
  ];
  const bead = (at: V, r: number, fill: number) =>
    sheet(
      skin,
      (beta, lambda) => add(at, mul(ball(beta, lambda), r)),
      [0.05, Math.PI - 0.05, 12],
      [0, Math.PI * 2, 20],
      () => at,
      () => [1, 0, fill]
    );
  const nose: V = [0, -0.345, TIP];
  const reach: V[] = [[0, -0.345, TIP + 0.04]];

  for (const side of [-1, 1]) {
    /* An eye: very small, set in the side of the head ahead of the brain. */
    const eye = skinAt(TIP - EYE_Z, side * form.eyeAround);
    if (side === 1 || !form.profile) bead(eye, form.eyeSize, 0.42);

    /*
     * An ear: a round, shallow cup standing out of the side of the head, set
     * as the form says.
     */
    const ear = form.ear;
    const root = skinAt(TIP - EAR_Z, side * ear.around);
    const out = unit([side * ear.out[0], ear.out[1], ear.out[2]]);
    const faces = unit([side * ear.faces[0], ear.faces[1], ear.faces[2]]);
    const across = unit(cross(out, faces));
    const face = unit(cross(across, out));
    const centre = add(root, mul(out, 0.27 * ear.size));
    const pinna = (r: number, a: number): V =>
      add(
        add(
          add(centre, mul(out, r * Math.cos(a) * (0.37 * ear.size))),
          mul(across, r * Math.sin(a) * (0.345 * ear.size) * (1 + 0.1 * Math.cos(a)))
        ),
        mul(face, -0.13 * ear.size * (1 - r * r))
      );
    for (let k = 0; k < 12; k++) reach.push(pinna(1, (k / 12) * Math.PI * 2));
    sheet(
      skin,
      pinna,
      [0.02, 1, 16],
      [0, Math.PI * 2, 56],
      () => add(centre, face),
      // Its rim is a drawn line, and a fainter one marks the fold inside it,
      // where it stands clear of the head.
      (p, _n, r, a) => {
        const clear = smooth((outside(p) - 1.0) / 0.12);
        const rim = smooth((r - 0.86) / 0.12);
        const fold =
          Math.exp(-Math.pow((r - 0.56) / 0.05, 2)) * smooth(Math.cos(a) * 2 + 0.6) * 0.3;
        return [1, (0.9 * rim + fold) * clear, 0.05 * clear];
      }
    );
  }

  /* A nose: a small bead at the very tip of the snout. */
  if (form.nose) bead([0, -0.335, TIP - 0.02], 0.062, 0.3);

  /*
   * The whiskers: two rows down each side of the snout, short by the nose
   * and long further back, sweeping out and a little back.
   */
  const hairs: number[] = [];
  const whisker = (from: V, heading: V, length: number, bright: number) => {
    const bend = add(from, mul(heading, length * 0.5));
    const tip = add(add(from, mul(heading, length * 0.84)), [
      0,
      -0.05 * length,
      -0.2 * length,
    ] as V);
    const steps = 14;
    let last = from;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const at: V = [0, 1, 2].map(
        (c) => (1 - t) * (1 - t) * from[c] + 2 * t * (1 - t) * bend[c] + t * t * tip[c]
      ) as V;
      const fade = (s: number) => bright * Math.pow(1 - s, 0.8);
      hairs.push(...last, ...at, fade((i - 1) / steps), fade(t));
      last = at;
    }
  };
  for (const side of [-1, 1]) {
    const rows = 6;
    for (let i = 0; i < rows; i++) {
      const t = i / (rows - 1);
      for (const row of [0, 1]) {
        if (row === 1 && i % 2 === 0) continue;
        const back = 0.2 + t * 0.8 + row * 0.07 + between(-0.035, 0.035);
        const from = skinAt(back, side * (row === 0 ? 1.4 : 1.95));
        // From the forward axis: the first points ahead and out, the last straight out and a little back.
        const swing = 0.78 + t * 0.85 + between(-0.12, 0.12);
        const lift = (row === 0 ? 0.24 : -0.16) + between(-0.1, 0.1);
        const heading = unit([
          side * Math.sin(swing) * Math.cos(lift),
          Math.sin(lift),
          Math.cos(swing) * Math.cos(lift),
        ]);
        const length =
          (0.36 + 0.9 * Math.pow(t, 0.8)) * (row === 0 ? 1 : 0.72) * between(0.8, 1.12);
        whisker(from, heading, length, row === 0 ? 0.7 : 0.5);
      }
    }
  }

  /* The mouth: a fine line low along each side of the snout, lifting a little at its corner. */
  if (form.profile) {
    for (const side of [-1, 1]) {
      const steps = 12;
      const at = (t: number) => skinAt(0.2 + 1.3 * t, side * (2.5 - 0.42 * t * t));
      for (let i = 0; i < steps; i++) {
        const bright = (t: number) => 0.5 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.1)), 0.7);
        hairs.push(
          ...at(i / steps),
          ...at((i + 1) / steps),
          bright(i / steps),
          bright((i + 1) / steps)
        );
      }
    }
  }

  /* The rest of the outline: round the head at a few places along it. */
  const outline: V[] = [];
  for (const back of [0.5, 1.2, 2.0, 2.8, 3.6, 4.4]) {
    for (let k = 0; k < 4; k++) outline.push(skinAt(back, (k / 4) * Math.PI * 2));
  }

  if (form.whole && spine) {
    for (let back = 5; back <= END; back += 0.6) {
      for (const around of [0, Math.PI / 2, -Math.PI / 2]) outline.push(skinAt(back, around));
    }
    outline.push(middle(END));

    /* The tail: slender, lying on the ground, curling on round the way the back curves. */
    const tailMiddle = (along: number): V => {
      const s = spine(TAIL_ROOT + along);
      return [s.x, -0.62 + (FLOOR + 0.12 + 0.62) * smooth(along / 1.6), s.z];
    };
    const tailAt = (along: number, around: number): V => {
      const s = spine(TAIL_ROOT + along);
      const end = TAIL - along;
      const r =
        (0.035 + 0.185 * Math.pow(Math.max(0, 1 - along / TAIL), 0.8)) *
        (end < 0.12 ? Math.sqrt(Math.max(0, 1 - Math.pow(1 - end / 0.12, 2))) : 1);
      const out = r * Math.sin(around);
      const [x, y, z] = tailMiddle(along);
      return [x + s.cos * out, y + r * Math.cos(around), z + s.sin * out];
    };
    sheet(
      skin,
      tailAt,
      [0, TAIL - 0.002, 110],
      [0, Math.PI * 2, 14],
      tailMiddle,
      // It fades in from under the rump, so no ring shows where it leaves the body.
      (_p, _n, along) => [
        (0.78 - 0.2 * smooth(along / TAIL)) * smooth((along - 0.15) / 0.6),
        0,
        0.03,
      ]
    );
    for (let along = 0.5; along <= TAIL; along += 0.45) outline.push(tailAt(along, 0));

    /*
     * The feet: four small paws showing from under the body, the hind ones
     * longer, each with its toes spread.
     */
    const foot = (back: number, side: number, splay: number, long: number, wide: number) => {
      // The animal is seen from its right: its left legs show through its body, fainter.
      const seen = side === 1 ? 1 : 0.42;
      const s = spine(back);
      const right: V = [s.cos * side, 0, s.sin * side];
      const ahead: V = [-s.sin, 0, s.cos];
      const heading = add(mul(ahead, Math.cos(splay)), mul(right, Math.sin(splay)));
      const beside = add(mul(right, Math.cos(splay)), mul(ahead, -Math.sin(splay)));
      const centre = add(
        add([s.x, FLOOR, s.z], mul(right, section(back).wide * 0.9)),
        mul(heading, long * 0.45)
      );
      const pad = (beta: number, lambda: number): V => {
        const b = ball(beta, lambda);
        return add(
          add(add(centre, mul(heading, long * b[2])), mul(beside, wide * (1 + 0.28 * b[2]) * b[0])),
          [0, 0.085 * b[1], 0]
        );
      };
      sheet(
        skin,
        pad,
        [0.05, Math.PI - 0.05, 12],
        [0, Math.PI * 2, 22],
        () => centre,
        () => [0.8 * seen, 0, 0.05 * seen]
      );
      // Its leg: a short limb from low on the flank down to the back of the paw.
      const hip = skinAt(back, side * 2.3);
      const ankle = add(centre, mul(heading, -long * 0.45));
      const run = unit([ankle[0] - hip[0], ankle[1] - hip[1], ankle[2] - hip[2]]);
      const legX = unit(cross(run, ahead));
      const legY = cross(run, legX);
      const along = (t: number): V => [0, 1, 2].map((c) => hip[c] + (ankle[c] - hip[c]) * t) as V;
      sheet(
        skin,
        (t, a) => {
          const r = 0.21 - 0.08 * t;
          return add(along(t), add(mul(legX, r * Math.cos(a)), mul(legY, r * Math.sin(a))));
        },
        [0.12, 1, 8],
        [0, Math.PI * 2, 14],
        along,
        () => [0.62 * seen, 0, 0.03 * seen]
      );
      for (let k = 0; k < 4; k++) {
        const fan = (k - 1.5) * 0.34;
        const way = add(mul(heading, Math.cos(fan)), mul(beside, Math.sin(fan)));
        const from = add(centre, add(mul(heading, long * 0.86), mul(beside, wide * 1.05 * fan)));
        const mid = add(from, mul(way, 0.11));
        const tip = add(from, mul(way, 0.2));
        hairs.push(
          ...from,
          ...mid,
          0.62 * seen,
          0.5 * seen,
          ...mid,
          ...tip,
          0.5 * seen,
          0.12 * seen
        );
        outline.push(tip);
      }
    };
    for (const side of [-1, 1]) {
      foot(6.9, side, 0.62, 0.4, 0.22);
      foot(10.7, side, 0.42, 0.56, 0.24);
    }
  }

  return {
    skin: new Float32Array(skin),
    skinCorners: skin.length / SKIN_FLOATS,
    hairs: new Float32Array(hairs),
    hairCount: hairs.length / HAIR_FLOATS,
    nose,
    reach,
    outline,
    nape: [0, topAt(TIP + 1.5), -1.5],
  };
}
