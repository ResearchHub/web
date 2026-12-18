import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Vector3 } from 'three';
import { ramp } from './scene';

// An illustration of a possible fusion, with no sequence or measured structure.
// X runs along the helix. Both folds and the site can be picked in this frame.
export const enum Part {
  Spine,
  Rung,
  Fanzor,
  Partner,
}
type Point = [number, number, number];
type Sample = { at: Vector3; outward: Vector3; halfWidth: number; thickness: number };
type Curve = { points: Sample[]; part: Part };
const TAU = Math.PI * 2;
const SPACING = 0.34;

function strand(x: number, sign: number) {
  const angle = (x * TAU) / (SPACING * 11) + 0.3;
  return new Vector3(0, sign * Math.cos(angle), sign * Math.sin(angle));
}

function dna(): Curve[] {
  const curves: Curve[] = [];
  const radius = 0.68;
  for (const side of [-1, 1]) {
    const points = Array.from({ length: 481 }, (_, i) => {
      const x = ((i - 240) * SPACING) / 10;
      const outward = strand(x, side);
      return {
        at: new Vector3(x, 0, 0).addScaledVector(outward, radius),
        outward,
        halfWidth: 0.145,
        thickness: 0.088,
      };
    });
    curves.push({ points, part: Part.Spine });
  }
  for (let i = -24; i <= 24; i++) {
    const x = i * SPACING;
    const across = strand(x, 1);
    const points = [-1, -0.86, -0.05, 0, 0.05, 0.86, 1].map((u) => ({
      at: new Vector3(x, 0, 0).addScaledVector(across, radius * u),
      outward: new Vector3(1, 0, 0),
      halfWidth: 0.062,
      thickness: 0.066,
    }));
    curves.push({ points, part: Part.Rung });
  }
  return curves;
}

// Each tuple lays a coiled ribbon between two points. Thin connecting loops
// turn the broad folds into a single continuous silhouette.
type Fold = [Point, Point, number, number];
const blue: Fold[] = [
  [[-1.85, 0.89, -0.35], [-1.36, 2.26, -0.65], 0.37, 0.7],
  [[-0.96, 2.6, -0.67], [0.78, 2.19, -0.88], 0.39, 1.6],
  [[-0.36, 1.52, -0.21], [0.73, 1.65, -0.29], 0.32, 1.5],
  [[1.45, 1.93, -0.42], [0.52, 0.46, -0.84], 0.36, 1.1],
  [[0.23, 0.46, -1.07], [-1.29, -0.81, -1.02], 0.32, 0.7],
  [[-2.11, -0.7, -0.08], [-1.29, 0.18, 1.06], 0.32, 0.2],
  [[-1.7, 0.89, 0.67], [-0.88, 2.04, 0.6], 0.44, 2.8],
  [[-0.52, 2.23, 0.54], [-0.15, 0.7, 0.43], 0.4, 0.7],
  [[0.3, 1.02, 0.49], [1.62, 1.85, 0.26], 0.37, 1.25],
  [[1.94, 1.18, 0], [1.14, 0.57, -0.98], 0.33, 0.1],
];
const copper: Fold[] = [
  [[0.83, -0.19, -0.94], [1.67, -1.31, -0.48], 0.34, 0.6],
  [[1.28, -1.61, -0.61], [-0.29, -2.01, -0.47], 0.38, 1.9],
  [[-0.61, -1.25, -0.35], [0.48, -0.85, 0.31], 0.31, 2.1],
  [[-0.66, -1.01, 0.73], [-0.14, -2.22, 0.54], 0.35, 0.5],
  [[0.32, -2.15, 0.34], [1.32, -0.92, 0.81], 0.4, 0.8],
  [[1.49, -0.68, 0.77], [0.53, 0.28, 0.94], 0.3, 1.6],
];

function coil([from, to, radius, start]: Fold): Sample[] {
  const a = new Vector3(...from);
  const b = new Vector3(...to);
  const axis = b.clone().sub(a);
  const angle = (TAU * axis.length()) / 0.62;
  axis.normalize();
  const u = new Vector3(0, 0, 1).cross(axis).normalize();
  const v = axis.clone().cross(u);
  const steps = Math.ceil(angle * 6);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const phi = angle * t + start;
    const outward = u.clone().multiplyScalar(Math.cos(phi)).addScaledVector(v, Math.sin(phi));
    const edge = ramp(Math.min(t, 1 - t), 0, 0.14);
    return {
      at: a.clone().lerp(b, t).addScaledVector(outward, radius),
      outward,
      halfWidth: 0.055 + 0.168 * edge,
      thickness: 0.055 - 0.015 * edge,
    };
  });
}

function link(a: Sample[], b: Sample[]): Sample[] {
  const start = a[a.length - 1].at;
  const end = b[0].at;
  const middle = start.clone().lerp(end, 0.5);
  middle.addScaledVector(middle.clone().normalize(), 0.38);
  const curve = new CatmullRomCurve3([
    start,
    start.clone().addScaledVector(
      start
        .clone()
        .sub(a[a.length - 2].at)
        .normalize(),
      0.18
    ),
    middle,
    end.clone().addScaledVector(end.clone().sub(b[1].at).normalize(), 0.18),
    end,
  ]);
  const normals = curve.computeFrenetFrames(36, false).normals;
  return curve.getSpacedPoints(36).map((at, i) => ({
    at,
    outward: normals[i],
    halfWidth: 0.056,
    thickness: 0.056,
  }));
}

export function molecularModel() {
  const curves = dna();
  let last: Sample[] | undefined;
  for (const [part, folds] of [
    [Part.Fanzor, blue],
    [Part.Partner, copper],
  ] as const) {
    for (const fold of folds) {
      const points = coil(fold);
      if (last) curves.push({ points: link(last, points), part });
      curves.push({ points, part });
      last = points;
    }
  }

  // Sweep an oval cross section around each path. Pack all the surfaces into
  // one draw call and bake the density of nearby folds into the ambient light.
  const sides = 12;
  const vertices: number[] = [],
    normals: number[] = [],
    attributes: number[] = [],
    indices: number[] = [];
  const neighbors = curves.flatMap(({ points }) => points.filter((_, i) => i % 5 === 0));
  const pathLengths = [0, 0, blue.length * 2 - 1, copper.length * 2];
  const order = [0, 0, 0, 0];
  for (const { points, part } of curves) {
    points.forEach(({ at, outward, halfWidth, thickness }, i) => {
      const direction = points[Math.min(i + 1, points.length - 1)].at
        .clone()
        .sub(points[Math.max(0, i - 1)].at)
        .normalize();
      const wide = outward.clone().cross(direction).normalize();
      const up = direction.clone().cross(wide);
      let shade = 0;
      for (const neighbor of neighbors) {
        const d = neighbor.at.distanceToSquared(at);
        if (d < 1.2 && d > 0.01) shade += (1.2 - d) * neighbor.halfWidth;
      }
      const occlusion = 1 / (1 + 0.21 * shade);
      const first = vertices.length / 3;
      for (let j = 0; j < sides; j++) {
        const u = Math.cos((TAU * j) / sides),
          v = Math.sin((TAU * j) / sides);
        const pos = at
          .clone()
          .addScaledVector(wide, halfWidth * u)
          .addScaledVector(up, thickness * v);
        const normal = wide
          .clone()
          .multiplyScalar(u / halfWidth)
          .addScaledVector(up, v / thickness)
          .normalize();
        vertices.push(pos.x, pos.y, pos.z);
        normals.push(normal.x, normal.y, normal.z);
        attributes.push(
          part,
          occlusion,
          u,
          (order[part] + i / (points.length - 1)) / (pathLengths[part] || 1)
        );
        if (i > 0) {
          const a = first + j,
            b = first + ((j + 1) % sides);
          indices.push(a - sides, b - sides, a, b - sides, b, a);
        }
      }
    });
    order[part]++;
  }
  const mesh = new BufferGeometry();
  mesh.setIndex(indices);
  mesh.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  mesh.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  mesh.setAttribute('detail', new Float32BufferAttribute(attributes, 4));
  return mesh;
}
