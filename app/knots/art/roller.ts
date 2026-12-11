import { bell, mulberry, play, ramp, thermal, type HeroStart, type Scene } from './scene';

/**
 * Hero option C, "Roller": tissue in section along the bottom of the hero, a
 * skin line with fibres under it and knots where the fibres are drawn tight,
 * and a foam roller that follows the pointer (or rolls back and forth on its
 * own). As it passes over a knot the knot lets go: the fibres spring apart,
 * there is a tingle over the spot, and warmth runs out along the fibres. A
 * while later the knot draws tight again. A schematic, not a measurement.
 */

const TEXT = '244 238 230';
const NIGHT_2 = '#12101b';
const FIBRES = 7;

interface Knot {
  x: number;
  size: number;
  /** 1 held tight, 0 let go; a little below zero as the fibres overshoot. */
  hold: number;
  velocity: number;
  /** Seconds since it let go; -1 before it ever has. */
  age: number;
  state: 'held' | 'released' | 'forming';
  rest: number;
  forming: number;
}

/** The tingle over a spot: short strokes standing off the skin. */
const SPARKS = [-1, -0.62, -0.28, 0, 0.3, 0.64, 1].map((at, i) => ({
  at,
  from: 12 + (i % 2) * 5,
  length: 10 + ((i * 7) % 3) * 4,
}));

export const createRoller: HeroStart = (canvas, options) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is unavailable');

  const random = mulberry(5);
  let W = 1;
  let H = 1;
  let dpr = 1;
  let tall = false;
  /** The skin line, the roller's radius and the fibres' spacing, in CSS pixels. */
  let skinY = 0;
  let R = 54;
  let gap = 13;
  let knots: Knot[] = [];
  let laidOutFor = 0;
  let time = 0;
  const roller = { x: -90, v: 0, turn: 0 };
  const pointer = { x: 0, last: -10 };

  const knotY = () => skinY + 18 + ((FIBRES - 1) * gap) / 2;

  const layOut = () => {
    knots = [];
    const make = (x: number, size: number): Knot => ({
      x,
      size,
      hold: 1,
      velocity: 0,
      age: -1,
      state: 'held',
      rest: 14,
      forming: 1,
    });
    if (tall) {
      [0.2, 0.52, 0.82].forEach((at) => knots.push(make(at * W, 24 + random() * 4)));
    } else {
      for (let x = 110 + random() * 60; x < W - 70; x += 210 + random() * 130) {
        knots.push(make(x, 36 + random() * 10));
      }
    }
    laidOutFor = W;
  };

  /** How tightly the fibres are held at `x`, and by which knot. */
  const skinAt = (x: number) => {
    let y = skinY + 10 * bell(x - roller.x, R * 1.25);
    for (const k of knots) y -= 9 * Math.max(k.hold, 0) * bell(x - k.x, k.size * 1.25);
    return y;
  };

  const fibreAt = (i: number, x: number) => {
    const y0 = skinY + 18 + i * gap;
    const centre = knotY();
    const side = i % 2 === 0 ? 1 : -1;
    let pull = 0;
    let weave = 0;
    for (const k of knots) {
      const dx = x - k.x;
      if (Math.abs(dx) > k.size * 3.4) continue;
      const near = bell(dx, k.size);
      pull += k.hold * near;
      weave += side * gap * 0.85 * k.hold * near * Math.sin((dx / k.size) * Math.PI);
    }
    const gathered = centre + (y0 - centre) / (1 + 3.1 * pull);
    const drift = 2 * Math.sin(x / 120 + i * 1.7 + time * 0.45);
    const pressed = 7 * bell(x - roller.x, R * 1.6) * bell(y0 - skinY, 90);
    return gathered + weave + drift + pressed;
  };

  const release = (knot: Knot) => {
    if (knot.state !== 'held') return;
    knot.state = 'released';
    knot.velocity = -4;
    knot.age = 0;
    knot.rest = 13 + random() * 6;
  };

  const scene: Scene = {
    // The roller three quarters of the way across, warmth in its wake.
    stillAt: 7.2,
    resize(w, h, ratio, inset) {
      W = w;
      H = h;
      dpr = ratio;
      tall = w / h < 0.9;
      if (tall) {
        R = 38;
        gap = 11;
        skinY = 194;
      } else {
        R = 54;
        gap = 13;
        skinY = h - inset - (18 + (FIBRES - 1) * gap + 24);
      }
      if (Math.abs(W - laidOutFor) > 40) layOut();
    },
    step(dt) {
      time += dt;
      // The roller follows the pointer; left alone, it rolls across and back.
      const following = time - pointer.last < 2.5;
      const span = tall ? 0.5 : 0.56;
      const target = following ? pointer.x : W * (0.5 - span * Math.cos((time * 2 * Math.PI) / 22));
      roller.v += (38 * (target - roller.x) - 12.3 * roller.v) * dt;
      roller.v = Math.max(-1500, Math.min(1500, roller.v));
      const before = roller.x;
      roller.x += roller.v * dt;
      roller.turn += (roller.x - before) / R;

      for (const knot of knots) {
        if (knot.age >= 0) knot.age += dt;
        if (knot.state === 'held') {
          const crossed = (before - knot.x) * (roller.x - knot.x) <= 0;
          if (knot.hold > 0.7 && (crossed || Math.abs(roller.x - knot.x) < 8)) release(knot);
        } else if (knot.state === 'released') {
          knot.velocity += (-60 * knot.hold - 7 * knot.velocity) * dt;
          knot.hold += knot.velocity * dt;
          // It stays let go while the roller is still on it.
          if (knot.age > knot.rest && Math.abs(roller.x - knot.x) > R * 2.5) {
            knot.state = 'forming';
            knot.forming = 0;
            knot.hold = 0;
            knot.velocity = 0;
          }
        } else {
          knot.forming = Math.min(1, knot.forming + dt / 5);
          const e = knot.forming;
          knot.hold = e * e * (3 - 2 * e);
          if (knot.forming >= 1) knot.state = 'held';
        }
      }
    },
    draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const step = 8;
      const depth = 18 + (FIBRES - 1) * gap + 30;
      const centre = knotY();

      // The tissue: a faint cool wash under the skin.
      const wash = ctx.createLinearGradient(0, skinY, 0, skinY + depth);
      wash.addColorStop(0, 'rgb(111 104 224 / 0.17)');
      wash.addColorStop(1, 'rgb(111 104 224 / 0)');
      ctx.beginPath();
      ctx.moveTo(0, skinAt(0));
      for (let x = step; x <= W + step; x += step) ctx.lineTo(x, skinAt(x));
      ctx.lineTo(W, skinY + depth);
      ctx.lineTo(0, skinY + depth);
      ctx.closePath();
      ctx.fillStyle = wash;
      ctx.fill();

      // Warmth where a knot has let go: a glow, and rings through the tissue.
      for (const k of knots) {
        if (k.age < 0) continue;
        const glow = k.size * (1.2 + 3.4 * (1 - Math.exp(-k.age * 1.1)));
        const alpha = 0.5 * Math.exp(-k.age * 0.5);
        if (alpha > 0.01) {
          const bloom = ctx.createRadialGradient(k.x, centre, 0, k.x, centre, glow);
          bloom.addColorStop(0, `rgb(255 186 77 / ${alpha})`);
          bloom.addColorStop(0.45, `rgb(255 125 69 / ${alpha * 0.4})`);
          bloom.addColorStop(1, 'rgb(230 71 123 / 0)');
          ctx.fillStyle = bloom;
          ctx.fillRect(k.x - glow, centre - glow, glow * 2, glow * 2);
        }
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, skinY - 2, W, depth + 40);
        ctx.clip();
        for (const delay of [0, 0.4]) {
          const age = k.age - delay;
          if (age < 0) continue;
          const ring = 0.6 * Math.exp(-age * 0.8);
          if (ring < 0.01) continue;
          ctx.beginPath();
          ctx.arc(k.x, centre, k.size * 0.8 + 190 * (1 - Math.exp(-age * 0.9)), 0, Math.PI * 2);
          ctx.strokeStyle = `rgb(255 186 77 / ${ring})`;
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }
        ctx.restore();
      }

      // The fibres, cool.
      const from = -step;
      const to = W + step;
      for (let i = 0; i < FIBRES; i++) {
        ctx.beginPath();
        for (let x = from; x <= to; x += step) {
          const y = fibreAt(i, x);
          if (x === from) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgb(${TEXT} / ${0.26 + (i % 3) * 0.07})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // Then warm, from each released knot outward along them.
      for (const k of knots) {
        if (k.age < 0) continue;
        const warmth = ramp(k.age, 0.05, 0.4) * (1 - ramp(k.age, 5.5, 9.5));
        if (warmth < 0.01) continue;
        const reach = 50 + 440 * (1 - Math.exp(-k.age * 0.7));
        const lit = ctx.createLinearGradient(k.x - reach, 0, k.x + reach, 0);
        lit.addColorStop(0, thermal(0.2, 0));
        lit.addColorStop(0.25, thermal(0.45, 0.8));
        lit.addColorStop(0.5, thermal(1, 1));
        lit.addColorStop(0.75, thermal(0.6, 0.8));
        lit.addColorStop(1, thermal(0.2, 0));
        ctx.globalAlpha = warmth;
        ctx.strokeStyle = lit;
        ctx.lineWidth = 1.7;
        for (let i = 0; i < FIBRES; i++) {
          ctx.beginPath();
          const start = Math.max(from, Math.floor((k.x - reach) / step) * step);
          const end = Math.min(to, k.x + reach);
          for (let x = start; x <= end; x += step) {
            const y = fibreAt(i, x);
            if (x === start) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      // The skin.
      ctx.beginPath();
      for (let x = from; x <= to; x += step) {
        const y = skinAt(x);
        if (x === from) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgb(${TEXT} / 0.92)`;
      ctx.lineWidth = 1.7;
      ctx.stroke();

      // A tingle over the spot, as it lets go.
      for (const k of knots) {
        if (k.age < 0 || k.age > 1.5) continue;
        const tingle = (1 - ramp(k.age, 0.5, 1.5)) * (0.55 + 0.45 * Math.sin(k.age * 34));
        ctx.strokeStyle = `rgb(255 237 199 / ${tingle})`;
        ctx.lineWidth = 1.5;
        for (const s of SPARKS) {
          const x = k.x + s.at * k.size * 1.5;
          const lean = s.at * 0.5;
          const y = skinAt(x) - 4;
          ctx.beginPath();
          ctx.moveTo(x + lean * s.from, y - s.from);
          ctx.lineTo(x + lean * (s.from + s.length), y - s.from - s.length);
          ctx.stroke();
        }
      }

      // The roller, resting on the skin.
      const ry = skinAt(roller.x) - R + 2;
      ctx.save();
      ctx.translate(roller.x, ry);
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, Math.PI * 2);
      ctx.fillStyle = NIGHT_2;
      ctx.fill();
      ctx.strokeStyle = `rgb(${TEXT} / 0.95)`;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.rotate(roller.turn);
      ctx.strokeStyle = `rgb(${TEXT} / 0.5)`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.36, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(0, -R + 7);
        ctx.lineTo(0, -R + 16);
        ctx.stroke();
      }
      ctx.restore();
    },
    pointer(x) {
      pointer.x = x;
      pointer.last = time;
    },
  };

  return play(canvas, scene, options);
};
