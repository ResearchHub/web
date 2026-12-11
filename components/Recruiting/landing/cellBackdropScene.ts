/**
 * The hero's backdrop, in WebGL: neural stem cells drift in from the left,
 * small, round, mostly nucleus. Most are lost along the way: the cell shrinks,
 * sheds a few blebs and is gone. A few differentiate into neurons, growing a
 * branching dendritic tree and one long axon as they travel on.
 *
 * Each cell is one point, shaded per pixel as a sphere; each neuron is a few
 * hundred overlapping spheres. A lens pass then blurs by depth, so most of it
 * stays soft. Loaded on its own, so `three` is not in the page's bundle.
 */

import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DepthTexture,
  Group,
  HalfFloatType,
  Mesh,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';

export interface CellScene {
  readonly setPaused: (paused: boolean) => void;
  readonly setVisible: (visible: boolean) => void;
  readonly stop: () => void;
}

const DIST = 400;
const FOV = 30;
const NEAR = 40;
const FAR = 1400;
const HALF_FOV_TAN = Math.tan((FOV * Math.PI) / 360);

/** It is soft and faint, so full pixel density and frame rate would be wasted on it. */
const PIXEL_RATIO = 1;
const FRAME_MS = 1000 / 30;

/** Cells, the first `NEURONS` of which differentiate. */
const CELLS = 210;
const NEURONS = 14;
/** Points per cell: the cell and the blebs it sheds. */
const POINTS_PER_CELL = 5;
const MAX_SPHERES = 1700;

/** When a still frame is taken, in seconds. */
const STILL_AT = 60;

const PAPER = 0xf9fafb;

/** A smooth 0 to 1, flat at both ends. */
const ease = (value: number) => {
  const f = Math.min(1, Math.max(0, value));
  return f * f * f * (f * (f * 6 - 15) + 10);
};

const CELL_VERTEX = `
  attribute float radius; attribute vec3 tint; attribute float seed; attribute float fade; attribute float kind;
  uniform float scale;
  varying vec3 vTint; varying vec3 vCentre; varying float vRadius; varying float vSeed; varying float vFade; varying float vKind;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vRadius = radius; vCentre = mv.xyz; vTint = tint; vSeed = seed; vFade = fade; vKind = kind;
    gl_Position = projectionMatrix * mv;
    gl_PointSize = 2.0 * radius * scale / -mv.z;
  }`;

const CELL_FRAGMENT = `
  uniform mat4 projectionMatrix; uniform float time; uniform vec3 paper;
  varying vec3 vTint; varying vec3 vCentre; varying float vRadius; varying float vSeed; varying float vFade; varying float vKind;
  void main() {
    vec2 c = gl_PointCoord * 2.0 - 1.0; c.y = -c.y;
    // a gently ruffling outline
    float ang = atan(c.y, c.x);
    float edge = 0.92 + 0.045 * sin(3.0 * ang + vSeed + time * 0.7) + 0.03 * sin(5.0 * ang - vSeed * 2.0 + time * 0.45);
    float l = length(c) / edge;
    if (l > 1.0) discard;
    vec2 s = c / edge;
    vec3 n = vec3(s, sqrt(1.0 - l * l));
    vec3 p = vCentre + n * vRadius;
    vec4 clip = projectionMatrix * vec4(p, 1.0);
    gl_FragDepth = clip.z / clip.w * 0.5 + 0.5;
    vec3 L = normalize(vec3(-0.5, 0.8, 0.9));
    float wrap = dot(n, L) * 0.45 + 0.55;
    float fres = pow(1.0 - n.z, 2.2);
    vec3 cyto = vTint * (0.5 + 0.62 * wrap) + vec3(0.13) * fres;
    vec3 col = cyto;
    // the nucleus and its nucleoli
    if (vKind > 0.05) {
      vec2 o = 0.16 * vec2(cos(vSeed), sin(vSeed));
      vec2 q = (s - o) / (0.62 * vKind);
      float dn = length(q);
      float inside = 1.0 - smoothstep(0.84, 1.0, dn);
      vec3 nn = vec3(q, sqrt(max(0.0, 1.0 - dn * dn)));
      float lw = dot(nn, L) * 0.4 + 0.6;
      float mott = sin(q.x * 7.0 + vSeed * 3.0) * sin(q.y * 6.0 - vSeed);
      vec3 nuc = vTint * vec3(0.66) * (0.5 + 0.6 * lw) * (0.95 + 0.06 * mott);
      float spots = (1.0 - smoothstep(0.07, 0.2, length(q - vec2(0.3, 0.15)))) + (1.0 - smoothstep(0.05, 0.16, length(q + vec2(0.25, 0.3))));
      nuc *= 1.0 - 0.22 * spots;
      col = mix(cyto, nuc, inside * (0.82 - 0.45 * fres));
    }
    col += vec3(1.0, 0.98, 0.95) * 0.3 * pow(max(dot(n, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 36.0);
    gl_FragColor = vec4(mix(paper, col, vFade), 1.0);
  }`;

const SPHERE_VERTEX = `
  attribute float radius;
  uniform float scale;
  varying vec3 vCentre; varying float vRadius;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vRadius = radius * length(modelMatrix[0].xyz);
    vCentre = mv.xyz;
    gl_Position = projectionMatrix * mv;
    gl_PointSize = 2.0 * vRadius * scale / -mv.z;
  }`;

const SPHERE_FRAGMENT = `
  uniform mat4 projectionMatrix; uniform vec3 tint; uniform vec3 paper;
  varying vec3 vCentre; varying float vRadius;
  void main() {
    vec2 c = gl_PointCoord * 2.0 - 1.0; c.y = -c.y;
    float d2 = dot(c, c);
    if (d2 > 1.0) discard;
    vec3 n = vec3(c, sqrt(1.0 - d2));
    vec3 p = vCentre + n * vRadius;
    vec4 clip = projectionMatrix * vec4(p, 1.0);
    gl_FragDepth = clip.z / clip.w * 0.5 + 0.5;
    vec3 L = normalize(vec3(-0.5, 0.8, 0.9));
    vec3 col = tint * (0.42 + 0.73 * max(dot(n, L), 0.0));
    col += tint * vec3(1.0, 0.3, 0.65) * 0.22 * max(dot(n, normalize(vec3(0.2, -0.9, 0.3))), 0.0);
    col += vec3(0.1, 0.16, 0.24) * pow(1.0 - n.z, 3.0) * (0.35 + 0.65 * max(dot(n, normalize(vec3(0.9, 0.2, 0.1))), 0.0));
    col += vec3(1.0, 0.96, 0.9) * 0.7 * pow(max(dot(n, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 70.0);
    col = mix(col, paper, smoothstep(300.0, 820.0, -p.z));
    gl_FragColor = vec4(col, 1.0);
  }`;

const LENS_VERTEX = `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const LENS_FRAGMENT = `
  uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 res;
  uniform float near; uniform float far; uniform float focus; uniform float range; uniform float blur;
  uniform vec3 paper;
  varying vec2 vUv;
  float zAt(vec2 uv) { float n = texture2D(tDepth, uv).x * 2.0 - 1.0; return 2.0 * near * far / (far + near - n * (far - near)); }
  float cocAt(float z) { return clamp(abs(z - focus) / range - 0.06, 0.0, 1.0); }
  void main() {
    float z0 = zAt(vUv);
    float c0 = cocAt(z0);
    vec3 acc = texture2D(tColor, vUv).rgb;
    float w = 1.0;
    float turn = 6.2832 * fract(sin(dot(vUv * res, vec2(41.3, 289.1))) * 9173.3);
    for (int i = 0; i < 40; i++) {
      float r = sqrt((float(i) + 0.5) / 40.0);
      float a = (float(i) + 0.5) * 2.39996323 + turn;
      vec2 uv = vUv + vec2(cos(a), sin(a)) * r * blur / res;
      float zs = zAt(uv);
      float cs = cocAt(zs);
      if (zs > z0) cs = min(cs, c0 * 1.6 + 0.02);
      float k = smoothstep(r - 0.12, r + 0.02, cs);
      acc += texture2D(tColor, uv).rgb * k;
      w += k;
    }
    vec3 col = acc / w;
    // calmer in the middle, where the words and the demo are
    vec2 q = vUv - 0.5;
    float calm = smoothstep(0.08, 0.42, length(q * vec2(1.0, 1.35)));
    col = min(mix(paper, col, mix(0.45, 1.0, calm)), vec3(1.0));
    gl_FragColor = vec4(pow(max(col, 0.0), vec3(1.0 / 2.2)), 1.0);
  }`;

/** The same sequence every time, so the page always opens on the same scene. */
function seededRandom(start: number): () => number {
  let seed = start;
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

/** One of a neuron's spheres, and how far along its branches it is. */
interface Sphere {
  readonly at: Vector3;
  readonly radius: number;
  readonly along: number;
}

interface Branch {
  readonly from: Vector3;
  readonly direction: Vector3;
  readonly length: number;
  readonly startRadius: number;
  readonly endRadius: number;
  readonly depth: number;
  readonly along: number;
  readonly wander: number;
}

const Z_AXIS = new Vector3(0, 0, 1);

/** Adds a tapering, wandering branch to `spheres`; a shallow one forks twice. */
function growBranch(spheres: Sphere[], branch: Branch, rand: () => number): void {
  const { length, startRadius, endRadius, depth, along, wander } = branch;
  const at = branch.from.clone();
  const direction = branch.direction.clone();
  const forks = depth < 2 ? [length * (0.3 + 0.2 * rand()), length * (0.62 + 0.2 * rand())] : [];
  let gone = 0;
  while (gone < length && spheres.length < MAX_SPHERES) {
    const radius = startRadius + (endRadius - startRadius) * (gone / length);
    const step = radius * 0.55;
    spheres.push({ at: at.clone(), radius, along: along + gone });
    direction.x += (rand() - 0.5) * wander;
    direction.y += (rand() - 0.5) * wander;
    direction.z += (rand() - 0.5) * wander * 0.3 - direction.z * 0.1;
    direction.normalize();
    at.addScaledVector(direction, step);
    gone += step;
    if (forks.length > 0 && gone > forks[0]) {
      forks.shift();
      const turn = (rand() < 0.5 ? -1 : 1) * (0.5 + 0.5 * rand());
      growBranch(
        spheres,
        {
          from: at,
          direction: direction.clone().applyAxisAngle(Z_AXIS, turn),
          length: (length - gone) * 0.85 + 0.5,
          startRadius: radius * 0.82,
          endRadius: endRadius * 0.8,
          depth: depth + 1,
          along: along + gone,
          wander,
        },
        rand
      );
    }
  }
}

/** A neuron in units of its cell body's radius, in the order its branches grow. */
function growNeuron(rand: () => number): Sphere[] {
  const spheres: Sphere[] = [];
  const turn = rand() * 6.28;
  const dendrites = 4 + Math.floor(rand() * 3);
  for (let k = 0; k < dendrites; k++) {
    const angle = turn + 1.2 + ((k + 0.5 * rand()) / dendrites) * 4;
    const direction = new Vector3(Math.cos(angle), Math.sin(angle), (rand() - 0.5) * 0.4);
    direction.normalize();
    growBranch(
      spheres,
      {
        from: direction.clone().multiplyScalar(0.8),
        direction,
        length: 3 + 2 * rand(),
        startRadius: 0.3,
        endRadius: 0.07,
        depth: 0,
        along: 0,
        wander: 0.3,
      },
      rand
    );
  }
  const axon = new Vector3(Math.cos(turn), Math.sin(turn), 0);
  growBranch(
    spheres,
    {
      from: axon.clone().multiplyScalar(0.85),
      direction: axon,
      length: 9 + 4 * rand(),
      startRadius: 0.17,
      endRadius: 0.085,
      depth: 1,
      along: 0,
      wander: 0.14,
    },
    rand
  );
  return spheres.sort((a, b) => a.along - b.along);
}

interface Cell {
  /** Becomes a neuron. */
  readonly chosen: boolean;
  /** Where on its way across it starts, and how fast it goes, in crossings. */
  readonly phase: number;
  readonly speed: number;
  readonly y: number;
  readonly z: number;
  readonly radius: number;
  /** How far across the page its fate is decided, 0 to 1. */
  readonly fateAt: number;
  readonly tone: Color;
  readonly seed: number;
  readonly opacity: number;
}

function makeCell(index: number, rand: () => number, tones: readonly Color[]): Cell {
  const chosen = index < NEURONS;
  const fateAt = chosen ? 0.1 + 0.55 * Math.sqrt(rand()) : 0.03 + 0.62 * Math.pow(rand(), 1.6);
  return {
    chosen,
    // A cell that will differentiate starts short of the point where it does,
    // so the page never opens on a finished neuron.
    phase: chosen ? rand() * Math.max(0.02, (fateAt * 1440 + 140) / 1760 - 0.05) : rand(),
    speed: 0.0105 + 0.006 * rand(),
    y: chosen ? 0.1 + 0.8 * rand() : 0.03 + 0.94 * rand(),
    z: chosen ? -4 + 14 * rand() : -160 + 150 * rand(),
    radius: chosen ? 12 + 2 * rand() : 9 + 8 * rand(),
    fateAt,
    tone: tones[Math.floor(rand() * tones.length)],
    seed: rand() * 6.28,
    opacity: chosen ? 0.92 : 0.6 + 0.3 * rand(),
  };
}

/** The cells' points, rewritten every frame. */
function makeCellPoints(paper: Color, cells: readonly Cell[]) {
  const total = CELLS * POINTS_PER_CELL;
  const position = new BufferAttribute(new Float32Array(total * 3), 3);
  const tint = new BufferAttribute(new Float32Array(total * 3), 3);
  const radius = new BufferAttribute(new Float32Array(total), 1);
  const fade = new BufferAttribute(new Float32Array(total), 1);
  const kind = new BufferAttribute(new Float32Array(total), 1);
  const seed = new BufferAttribute(new Float32Array(total), 1);
  cells.forEach((cell, i) => {
    for (let k = 0; k < POINTS_PER_CELL; k++) {
      seed.setX(i * POINTS_PER_CELL + k, cell.seed + k * 1.7);
    }
  });

  const geometry = new BufferGeometry();
  const changing = { position, tint, radius, fade, kind };
  Object.entries(changing).forEach(([name, attribute]) => geometry.setAttribute(name, attribute));
  geometry.setAttribute('seed', seed);

  const material = new ShaderMaterial({
    uniforms: { scale: { value: 1 }, time: { value: 0 }, paper: { value: paper } },
    vertexShader: CELL_VERTEX,
    fragmentShader: CELL_FRAGMENT,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;

  return {
    points,
    material,
    radius,
    put(
      index: number,
      at: readonly [number, number, number],
      size: number,
      color: Color,
      opacity: number,
      nucleus: number
    ) {
      position.setXYZ(index, at[0], at[1], at[2]);
      tint.setXYZ(index, color.r, color.g, color.b);
      radius.setX(index, size);
      fade.setX(index, opacity);
      kind.setX(index, nucleus);
    },
    commit() {
      Object.values(changing).forEach((attribute) => {
        attribute.needsUpdate = true;
      });
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

/** The neurons' spheres, each neuron a group that rides on its cell. */
function makeNeurons(paper: Color, rand: () => number) {
  const material = new ShaderMaterial({
    uniforms: {
      scale: { value: 1 },
      tint: { value: new Color(0x9499a4).lerp(paper, 0.1) },
      paper: { value: paper },
    },
    vertexShader: SPHERE_VERTEX,
    fragmentShader: SPHERE_FRAGMENT,
  });
  const neurons = Array.from({ length: NEURONS }, () => {
    const spheres = growNeuron(rand);
    const geometry = new BufferGeometry();
    const position = new Float32Array(spheres.flatMap(({ at }) => [at.x, at.y, at.z]));
    const radius = new Float32Array(spheres.map((sphere) => sphere.radius));
    geometry.setAttribute('position', new BufferAttribute(position, 3));
    geometry.setAttribute('radius', new BufferAttribute(radius, 1));
    geometry.setDrawRange(0, 0);
    const points = new Points(geometry, material);
    points.frustumCulled = false;
    const group = new Group();
    group.add(points);
    return { group, geometry, count: spheres.length };
  });
  return {
    neurons,
    material,
    dispose() {
      neurons.forEach(({ geometry }) => geometry.dispose());
      material.dispose();
    },
  };
}

/** The last pass: depth of field over the rendered frame, and the fade to paper. */
function makeLens(paper: Color) {
  const depth = new DepthTexture(2, 2);
  const target = new WebGLRenderTarget(2, 2, { depthTexture: depth, type: HalfFloatType });
  const material = new ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tColor: { value: target.texture },
      tDepth: { value: depth },
      res: { value: new Vector2(2, 2) },
      near: { value: NEAR },
      far: { value: FAR },
      focus: { value: DIST },
      range: { value: 90 },
      blur: { value: 15 },
      paper: { value: paper },
    },
    vertexShader: LENS_VERTEX,
    fragmentShader: LENS_FRAGMENT,
  });
  const plane = new PlaneGeometry(2, 2);
  const scene = new Scene();
  scene.add(new Mesh(plane, material));
  return {
    target,
    material,
    scene,
    camera: new OrthographicCamera(-1, 1, 1, -1, 0, 1),
    dispose() {
      target.dispose();
      depth.dispose();
      material.dispose();
      plane.dispose();
    },
  };
}

/** Starts the scene on `canvas`; throws where there is no WebGL. */
export function startCellScene(canvas: HTMLCanvasElement, still: boolean): CellScene {
  const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'low-power' });
  const paper = new Color(PAPER);
  renderer.setClearColor(paper, 1);
  renderer.setPixelRatio(PIXEL_RATIO);

  const rand = seededRandom(20261128);
  const tones = [0xc6c9d0, 0xd2d4da, 0xbcc0c8, 0xdcdee3].map((hex) => new Color(hex));
  const committed = new Color(0x8d929d);
  const neurons = makeNeurons(paper, rand);
  const cells = Array.from({ length: CELLS }, (_, i) => makeCell(i, rand, tones));
  const cellPoints = makeCellPoints(paper, cells);
  const lens = makeLens(paper);

  const scene = new Scene();
  scene.add(cellPoints.points, ...neurons.neurons.map(({ group }) => group));
  const camera = new PerspectiveCamera(FOV, 1, NEAR, FAR);
  camera.position.set(0, 0, DIST);

  let width = 1;
  let height = 1;
  const color = new Color();

  const placeNeuron = (
    index: number,
    cell: Cell,
    at: Vector3,
    size: number,
    since: number,
    clock: number
  ) => {
    const { group, geometry, count } = neurons.neurons[index];
    group.position.copy(at);
    group.scale.setScalar(Math.max(size, 1e-4));
    group.rotation.z = cell.seed + clock * 0.015;
    geometry.setDrawRange(0, Math.floor(count * ease((since - 0.6) / 7)));
  };

  const at = new Vector3();
  const placeCell = (cell: Cell, index: number, clock: number, grown: number) => {
    const unitsPerPixel = (2 * (DIST - cell.z) * HALF_FOV_TAN) / height;
    const across = (clock * cell.speed + cell.phase) % 1;
    // Seconds since this cell's fate was decided.
    const since = (across - (cell.fateAt * width + 140) / (width + 320)) / cell.speed;
    const drift = 10 * Math.sin(clock * 0.2 + cell.seed);
    at.set(
      (-140 + (width + 320) * across - width / 2) * unitsPerPixel,
      (height / 2 - (cell.y * height + drift)) * unitsPerPixel,
      cell.z
    );
    const edge = Math.min(1, across / 0.04, (1 - across) / 0.04);
    const breath = 1 + 0.03 * Math.sin(clock * 0.9 + cell.seed);
    const size = cell.radius * unitsPerPixel * grown * edge * breath;
    const first = index * POINTS_PER_CELL;

    if (cell.chosen) {
      const changed = ease(since / 4);
      color.copy(cell.tone).lerp(committed, changed);
      cellPoints.put(first, [at.x, at.y, at.z], size, color, cell.opacity, 1 - 0.3 * changed);
      for (let k = 1; k < POINTS_PER_CELL; k++) cellPoints.radius.setX(first + k, 0);
      placeNeuron(index, cell, at, size, since, clock);
      return;
    }

    const lost = Math.min(1, Math.max(0, since / 1.4));
    const dying = ease(lost);
    const opacity = cell.opacity * (1 - dying);
    const shrunk = lost >= 1 ? 0 : size * (1 - 0.45 * dying);
    cellPoints.put(first, [at.x, at.y, at.z], shrunk, cell.tone, opacity, 1);
    for (let k = 1; k < POINTS_PER_CELL; k++) {
      const angle = cell.seed + k * 1.571 + 0.4 * Math.sin(k * 5.1 + cell.seed);
      const reach = size * (0.75 + 1.1 * dying);
      cellPoints.put(
        first + k,
        [at.x + Math.cos(angle) * reach, at.y + Math.sin(angle) * reach, at.z],
        size * 0.3 * Math.sin(Math.PI * lost),
        cell.tone,
        opacity,
        0
      );
    }
  };

  let time = still ? STILL_AT : 0;
  const draw = () => {
    const grown = still ? 1 : ease(time / 0.9);
    cellPoints.material.uniforms.time.value = time;
    cells.forEach((cell, i) => placeCell(cell, i, time, grown));
    cellPoints.commit();
    renderer.setRenderTarget(lens.target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(lens.scene, lens.camera);
  };

  const layout = () => {
    width = canvas.clientWidth || 1;
    height = canvas.clientHeight || 1;
    renderer.setSize(width, height, false);
    lens.target.setSize(width * PIXEL_RATIO, height * PIXEL_RATIO);
    lens.material.uniforms.res.value.set(width * PIXEL_RATIO, height * PIXEL_RATIO);
    lens.material.uniforms.blur.value = 15 * PIXEL_RATIO * (height / 840);
    const scale = (height * PIXEL_RATIO) / (2 * HALF_FOV_TAN);
    cellPoints.material.uniforms.scale.value = scale;
    neurons.material.uniforms.scale.value = scale;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    draw();
  };

  let frame = 0;
  let last = 0;
  let paused = false;
  let visible = true;
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    if (last !== 0 && now - last < FRAME_MS - 2) return;
    time += last === 0 ? 0 : Math.min(0.1, (now - last) / 1000);
    last = now;
    draw();
  };
  const follow = () => {
    const run = !still && !paused && visible;
    if (run && frame === 0) {
      last = 0;
      frame = requestAnimationFrame(tick);
    } else if (!run && frame !== 0) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };

  layout();
  const resize = new ResizeObserver(layout);
  resize.observe(canvas);
  follow();

  return {
    setPaused(next) {
      paused = next;
      follow();
    },
    setVisible(next) {
      visible = next;
      follow();
    },
    stop() {
      cancelAnimationFrame(frame);
      resize.disconnect();
      cellPoints.dispose();
      neurons.dispose();
      lens.dispose();
      renderer.dispose();
    },
  };
}
