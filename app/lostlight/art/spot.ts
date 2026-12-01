import { clamp01, mulberry, play, type HeroStart, type Scene } from './scene';

/**
 * Hero option Q, "Spot the difference": the search as a casual puzzle game.
 * Two cards, each holding a glass plate of the same patch of sky as a
 * photographic negative (dark stars on pale glass), tabbed "1950" and
 * "1952". The 1950 plate has nine points the 1952 plate lacks; a strip below
 * counts them into nine slots, keeps the time and offers a hint.
 *
 * A tap on one of the nine, on either plate, rings it in amber with a
 * bounce and a tick, and the 1952 plate shows a dashed ring where it is
 * missing. A tap on nothing gets a small X and a shake. Left alone (at
 * first, and after a few idle seconds) a ghost finger plays by itself; when
 * the player stalls, one point pulses as a hint. All nine found: one banner,
 * then the cards are swept away and a new pair is dealt.
 */

const NINE = 9;
const STARS = 95;
/** Seconds without input before the ghost takes over again. */
const IDLE = 10;
/** Seconds without a find before a hint. */
const HINT_AFTER = 6;
/** The ghost's beats: travel, press, then a breath. */
const MOVE = 0.75;
const PRESS = 0.25;
const REST = 0.4;
/** When, after a deal, the ghost first moves. */
const GHOST_START = 1.0;
/** How long the win is held before the cards go. */
const WIN_HOLD = 4.2;
const EXIT = 0.5;

interface Point {
  u: number;
  v: number;
  r: number;
}

interface Card {
  year: string;
  caption: string;
  tab: string;
  cx: number;
  cy: number;
  rot: number;
  plate: HTMLCanvasElement | null;
  shakeAt: number;
}

interface Pose {
  x: number;
  y: number;
  rot: number;
  scale: number;
  alpha: number;
}

const easeOutBack = (x: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const easeInOut = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

/** A rounded rectangle's path. */
function rounded(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const k = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + k, y);
  c.arcTo(x + w, y, x + w, y + h, k);
  c.arcTo(x + w, y + h, x, y + h, k);
  c.arcTo(x, y + h, x, y, k);
  c.arcTo(x, y, x + w, y, k);
  c.closePath();
}

/** "#f2954a" with an opacity. */
function withAlpha(hex: string, alpha: number): string {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((ch) => ch + ch).join('') : h;
  const n = parseInt(full, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

const CARD = '#fffaf0';
const CARD_EDGE = '#d9ccb2';
const GLASS = '#eceee4';
const INK = '#1b2231';
const TAB_LATER = '#6a7ba3';
const MISS = '#ef5d5d';
const HUD = '#18223a';
const HUD_EDGE = '#0b1224';

export const createSpot: HeroStart = (canvas, options) => {
  const c = canvas.getContext('2d');
  if (!c) throw new Error('No 2D context');
  const ctx = c as CanvasRenderingContext2D & { letterSpacing?: string };
  const accent = options.accent || '#f2954a';
  const accentDeep = '#c96f2b';
  const family = getComputedStyle(canvas).fontFamily || 'system-ui, sans-serif';
  const font = (weight: number, px: number) => `${weight} ${px}px ${family}`;

  let width = 1;
  let height = 1;
  let dpr = 1;
  let screen = 1;
  let phone = false;
  let t = 0;

  // Layout, set on resize.
  let cw = 200; // card width
  let ch = 220; // card height
  let pad = 14;
  let ps = 170; // plate side
  let plateTop = 0; // plate's top, in card-local pixels from the card's centre
  let hud = { x: 0, y: 0, k: 1 };
  let hintButton = { x: 0, y: 0, r: 0 };
  let titleY = 0;
  let middle = { x: 0, y: 0 };

  const cards: Card[] = [
    {
      year: '1950',
      caption: '1950 · the first plate',
      tab: accent,
      cx: 0,
      cy: 0,
      rot: -0.06,
      plate: null,
      shakeAt: -9,
    },
    {
      year: '1952',
      caption: '1952 · the same sky',
      tab: TAB_LATER,
      cx: 0,
      cy: 0,
      rot: 0.045,
      plate: null,
      shakeAt: -9,
    },
  ];

  // The round.
  let round = 0;
  let stars: Point[] = [];
  let nine: Point[] = [];
  let foundAt: number[] = [];
  let roundStart = 0;
  let doneAt = -1;
  let exitAt = -1;
  let lastFind = 0;
  let lastInput = -1e9;
  let hintIndex = -1;
  let hintAt = -9;
  const misses: { card: number; u: number; v: number; at: number }[] = [];
  const plusses: { x: number; y: number; at: number }[] = [];
  const ripples: { x: number; y: number; at: number }[] = [];

  // The ghost finger.
  const ghost = {
    x: 0,
    y: 0,
    seen: 0,
    phase: 'wait' as 'wait' | 'move' | 'press',
    since: 0,
    fromX: 0,
    fromY: 0,
    target: -1,
    placed: false,
  };
  let pointer: { x: number; y: number; at: number } | null = null;

  const deal = () => {
    const random = mulberry(1950 + round * 131);
    stars = [];
    for (let i = 0; i < STARS; i++) {
      const big = random();
      stars.push({
        u: 0.05 + random() * 0.9,
        v: 0.05 + random() * 0.9,
        r: 0.0032 + Math.pow(big, 3.2) * 0.014,
      });
    }
    nine = [];
    let tries = 0;
    while (nine.length < NINE && tries < 4000) {
      tries++;
      const p = { u: 0.1 + random() * 0.8, v: 0.1 + random() * 0.8, r: 0.0085 + random() * 0.003 };
      if (nine.some((q) => Math.hypot(q.u - p.u, q.v - p.v) < 0.17)) continue;
      if (stars.some((s) => Math.hypot(s.u - p.u, s.v - p.v) < 0.04)) continue;
      nine.push(p);
    }
    foundAt = nine.map(() => -1);
    roundStart = t;
    lastFind = t;
    doneAt = -1;
    exitAt = -1;
    hintIndex = -1;
    misses.length = 0;
    plusses.length = 0;
    ghost.phase = 'wait';
    ghost.since = t;
    ghost.target = -1;
    renderPlates();
  };

  /** Each card's glass, drawn once per deal and size. */
  const renderPlates = () => {
    const side = Math.max(1, Math.round(ps * dpr));
    cards.forEach((card, index) => {
      const p = card.plate ?? document.createElement('canvas');
      card.plate = p;
      p.width = side;
      p.height = side;
      const g = p.getContext('2d');
      if (!g) return;
      const s = side;
      // Pale glass, a touch darker toward its edges, as a negative is.
      const tone = g.createRadialGradient(s * 0.45, s * 0.4, s * 0.1, s * 0.5, s * 0.5, s * 0.75);
      tone.addColorStop(0, index === 0 ? '#f3f4ec' : '#f0f2ea');
      tone.addColorStop(1, index === 0 ? '#dcdfd3' : '#d8dcd2');
      g.fillStyle = tone;
      g.fillRect(0, 0, s, s);
      // Emulsion grain.
      const grain = mulberry(77 + index * 9 + round);
      for (let i = 0; i < 2600; i++) {
        g.fillStyle = grain() < 0.5 ? 'rgba(20, 28, 40, 0.07)' : 'rgba(255, 255, 255, 0.35)';
        g.fillRect(grain() * s, grain() * s, dpr * 0.8, dpr * 0.8);
      }
      const dot = (pt: Point) => {
        const r = Math.max(dpr * 0.9, pt.r * s);
        if (pt.r > 0.009) {
          const halo = g.createRadialGradient(pt.u * s, pt.v * s, 0, pt.u * s, pt.v * s, r * 2.6);
          halo.addColorStop(0, 'rgba(27, 34, 49, 0.35)');
          halo.addColorStop(1, 'rgba(27, 34, 49, 0)');
          g.fillStyle = halo;
          g.beginPath();
          g.arc(pt.u * s, pt.v * s, r * 2.6, 0, Math.PI * 2);
          g.fill();
        }
        g.fillStyle = INK;
        g.beginPath();
        g.arc(pt.u * s, pt.v * s, r, 0, Math.PI * 2);
        g.fill();
      };
      stars.forEach(dot);
      if (index === 0) nine.forEach(dot);
      // A thin bevel line round the glass.
      g.strokeStyle = 'rgba(27, 34, 49, 0.18)';
      g.lineWidth = dpr;
      g.strokeRect(dpr * 0.5, dpr * 0.5, s - dpr, s - dpr);
    });
  };

  /** Where a card is drawn this frame, with its deal, exit and shake. */
  const pose = (index: number): Pose => {
    const card = cards[index];
    const delay = index * 0.12;
    const p = clamp01((t - roundStart - delay) / 0.6);
    const e = easeOutBack(p);
    let x = card.cx;
    let y = card.cy - (1 - e) * ch * 0.35;
    let rot = card.rot * (1 + (1 - e) * 3);
    let scale = 0.92 + 0.08 * Math.min(1, e);
    let alpha = clamp01(p * 3);
    const shake = t - card.shakeAt;
    if (shake < 0.4) x += Math.sin(shake * 46) * 7 * (1 - shake / 0.4);
    if (exitAt >= 0) {
      const q = easeInOut(clamp01((t - exitAt - delay * 0.5) / EXIT));
      y += q * ch * 0.25;
      rot += q * card.rot * 2;
      scale *= 1 - 0.08 * q;
      alpha *= 1 - q;
    }
    return { x, y, rot, scale, alpha };
  };

  /** A point on a card's plate (0 to 1 each way) in page pixels. */
  const toScreen = (index: number, u: number, v: number) => {
    const p = pose(index);
    const lx = (-ps / 2 + u * ps) * p.scale;
    const ly = (plateTop + v * ps) * p.scale;
    const cos = Math.cos(p.rot);
    const sin = Math.sin(p.rot);
    return { x: p.x + lx * cos - ly * sin, y: p.y + lx * sin + ly * cos };
  };

  /** Page pixels to a card's plate, 0 to 1 each way inside it. */
  const toPlate = (index: number, x: number, y: number) => {
    const p = pose(index);
    const dx = x - p.x;
    const dy = y - p.y;
    const cos = Math.cos(-p.rot);
    const sin = Math.sin(-p.rot);
    const lx = (dx * cos - dy * sin) / p.scale;
    const ly = (dx * sin + dy * cos) / p.scale;
    return { u: (lx + ps / 2) / ps, v: (ly - plateTop) / ps };
  };

  const onPlate = (u: number, v: number) => u >= 0 && u <= 1 && v >= 0 && v <= 1;
  const foundCount = () => foundAt.filter((f) => f >= 0).length;

  const find = (i: number) => {
    if (foundAt[i] >= 0 || doneAt >= 0) return;
    foundAt[i] = t;
    lastFind = t;
    if (hintIndex === i) hintIndex = -1;
    const at = toScreen(0, nine[i].u, nine[i].v);
    plusses.push({ x: at.x, y: at.y, at: t });
    if (foundCount() === NINE) doneAt = t;
  };

  const showHint = () => {
    const next = foundAt.findIndex((f) => f < 0);
    if (next < 0) return;
    hintIndex = next;
    hintAt = t;
  };

  const resize = (w: number, h: number, ratio: number, scr: number) => {
    const sizeChanged = Math.round(w) !== Math.round(width) || ratio !== dpr;
    width = w;
    height = h;
    dpr = ratio;
    screen = scr;
    phone = w < 768;
    const hudH = phone ? 40 : 58;
    if (phone) {
      const top = 74;
      const bottom = screen * 0.37;
      const avail = bottom - top;
      const gap = 12;
      cw = Math.min((w - 32 - gap) / 2, (avail - 10 - hudH) / 1.25);
      ch = cw * 1.1;
      const tab = cw * 0.12;
      const block = tab + ch + 10 + hudH;
      const y0 = top + (avail - block) / 2 + tab;
      middle = { x: w / 2, y: y0 + ch / 2 };
      cards[0].cx = w / 2 - cw / 2 - gap / 2;
      cards[1].cx = w / 2 + cw / 2 + gap / 2;
      cards[0].cy = middle.y;
      cards[1].cy = middle.y + 4;
      hud = { x: w / 2, y: y0 + ch + 10 + hudH / 2, k: 1 };
      titleY = -1;
    } else {
      const x0 = w * 0.565;
      const x1 = w * 0.955;
      const gap = Math.min(30, (x1 - x0) * 0.05);
      cw = Math.min((x1 - x0 - gap) / 2, h * 0.34);
      ch = cw * 1.1;
      const tab = cw * 0.12;
      const block = 36 + tab + ch + 26 + hudH;
      const y0 = h * 0.5 - block / 2;
      titleY = y0 + 10;
      const cy = y0 + 36 + tab + ch / 2;
      middle = { x: (x0 + x1) / 2, y: cy };
      cards[0].cx = middle.x - cw / 2 - gap / 2;
      cards[1].cx = middle.x + cw / 2 + gap / 2;
      cards[0].cy = cy;
      cards[1].cy = cy + 10;
      hud = { x: middle.x, y: cy + ch / 2 + 26 + hudH / 2, k: 1 };
    }
    pad = cw * 0.07;
    ps = cw - pad * 2;
    plateTop = -ch / 2 + pad;
    if (!ghost.placed) {
      ghost.x = hud.x + cw * 0.3;
      ghost.y = hud.y - 10;
      ghost.placed = true;
    }
    if (sizeChanged || !cards[0].plate) renderPlates();
  };

  const stepGhost = (dt: number, auto: boolean) => {
    ghost.seen += ((auto ? 1 : 0) - ghost.seen) * Math.min(1, dt * 6);
    if (!auto) {
      ghost.phase = 'wait';
      ghost.since = t;
      return;
    }
    const elapsed = t - ghost.since;
    if (ghost.phase === 'wait') {
      if (t - roundStart < GHOST_START || elapsed < REST) return;
      let best = -1;
      let bestD = Infinity;
      nine.forEach((p, i) => {
        if (foundAt[i] >= 0) return;
        const at = toScreen(0, p.u, p.v);
        const d = Math.hypot(at.x - ghost.x, at.y - ghost.y);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      if (best < 0) return;
      ghost.target = best;
      ghost.fromX = ghost.x;
      ghost.fromY = ghost.y;
      ghost.phase = 'move';
      ghost.since = t;
    } else if (ghost.phase === 'move') {
      const goal = toScreen(0, nine[ghost.target].u, nine[ghost.target].v);
      const q = easeInOut(clamp01(elapsed / MOVE));
      ghost.x = ghost.fromX + (goal.x - ghost.fromX) * q;
      ghost.y = ghost.fromY + (goal.y - ghost.fromY) * q;
      if (elapsed >= MOVE) {
        ghost.phase = 'press';
        ghost.since = t;
      }
    } else if (elapsed >= PRESS) {
      ripples.push({ x: ghost.x, y: ghost.y, at: t });
      find(ghost.target);
      ghost.phase = 'wait';
      ghost.since = t;
    }
  };

  const step = (dt: number) => {
    t += dt;
    if (doneAt >= 0 && exitAt < 0 && t - doneAt > WIN_HOLD) exitAt = t;
    if (exitAt >= 0 && t - exitAt > EXIT + 0.15) {
      round++;
      deal();
    }
    const auto = doneAt < 0 && t - lastInput > IDLE;
    stepGhost(dt, auto);
    if (!auto && doneAt < 0 && t - Math.max(lastFind, hintAt, roundStart) > HINT_AFTER) showHint();
    while (plusses.length && t - plusses[0].at > 0.9) plusses.shift();
    while (ripples.length && t - ripples[0].at > 0.5) ripples.shift();
    while (misses.length && t - misses[0].at > 0.8) misses.shift();
  };

  // Drawing.

  const drawBackdrop = () => {
    ctx.fillStyle = options.ground || '#0a1222';
    ctx.fillRect(0, 0, width, height);
    // A soft violet spotlight behind the table.
    const r = Math.max(cw * 2.2, 260);
    const glow = ctx.createRadialGradient(middle.x, middle.y, 0, middle.x, middle.y, r);
    glow.addColorStop(0, 'rgba(118, 104, 255, 0.20)');
    glow.addColorStop(0.55, 'rgba(70, 92, 200, 0.08)');
    glow.addColorStop(1, 'rgba(70, 92, 200, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
    // A game-board dot grid, fading out from the cards.
    const step = phone ? 18 : 24;
    for (let y = step / 2; y < (phone ? screen * 0.42 : height); y += step) {
      for (let x = step / 2; x < width; x += step) {
        const d = Math.hypot(x - middle.x, y - middle.y) / r;
        const a = 0.13 * clamp01(1.15 - d);
        if (a < 0.01) continue;
        ctx.fillStyle = `rgba(190, 200, 255, ${a})`;
        ctx.fillRect(x - 1, y - 1, 2, 2);
      }
    }
  };

  /** A loose, hand-drawn ring: a little more than once round, a little uneven. */
  const ring = (x: number, y: number, r: number, progress: number, seed: number) => {
    const turns = 1.14;
    const start = -1.9 + seed * 1.3;
    const n = 48;
    const until = Math.max(2, Math.round(n * progress));
    ctx.beginPath();
    for (let i = 0; i <= until; i++) {
      const a = start + (i / n) * Math.PI * 2 * turns;
      const wobble = 1 + 0.07 * Math.sin(a * 2 + seed * 3) + 0.04 * (i / n);
      const px = x + Math.cos(a) * r * wobble * 1.08;
      const py = y + Math.sin(a) * r * wobble * 0.94;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  };

  const tick = (x: number, y: number, s: number) => {
    ctx.beginPath();
    ctx.moveTo(x - s * 0.45, y + s * 0.02);
    ctx.lineTo(x - s * 0.12, y + s * 0.34);
    ctx.lineTo(x + s * 0.48, y - s * 0.3);
    ctx.stroke();
  };

  const drawCard = (index: number) => {
    const card = cards[index];
    const p = pose(index);
    if (p.alpha <= 0.001) return;
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.scale(p.scale, p.scale);
    const x = -cw / 2;
    const y = -ch / 2;
    const radius = cw * 0.07;
    const chunk = Math.max(4, cw * 0.025);

    // The folder tab, behind the card.
    const tabW = cw * 0.36;
    const tabH = cw * 0.15;
    ctx.fillStyle = card.tab;
    rounded(ctx, x + cw * 0.06, y - tabH * 0.72, tabW, tabH + radius, radius * 0.8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = font(800, Math.round(cw * 0.075));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(card.year, x + cw * 0.06 + tabW / 2, y - tabH * 0.26);

    // A soft shadow, then a chunky edge, then the card.
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = cw * 0.12;
    ctx.shadowOffsetY = cw * 0.05;
    ctx.fillStyle = CARD_EDGE;
    rounded(ctx, x, y + chunk, cw, ch, radius);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = CARD;
    rounded(ctx, x, y, cw, ch, radius);
    ctx.fill();

    // The plate.
    if (card.plate) ctx.drawImage(card.plate, -ps / 2, plateTop, ps, ps);

    // The caption under the plate.
    ctx.fillStyle = 'rgba(40, 46, 60, 0.62)';
    ctx.font = font(600, Math.max(9, Math.round(cw * 0.052)));
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(card.caption, -ps / 2, plateTop + ps + (ch / 2 - (plateTop + ps)) / 2 + 1);

    // Found rings: solid on 1950, dashed where 1952 is missing it.
    const ringR = Math.max(9, ps * 0.05);
    nine.forEach((pt, i) => {
      const at = foundAt[i];
      if (at < 0) return;
      const age = t - at;
      const px = -ps / 2 + pt.u * ps;
      const py = plateTop + pt.v * ps;
      const pop = easeOutBack(clamp01(age / 0.38));
      const win =
        doneAt >= 0 ? Math.max(0, Math.sin(clamp01((t - doneAt - i * 0.07) / 0.5) * Math.PI)) : 0;
      const r = ringR * (0.55 + 0.45 * pop) * (1 + win * 0.25);
      ctx.strokeStyle = accent;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(2.2, cw * 0.014);
      if (index === 1) ctx.setLineDash([ctx.lineWidth * 1.4, ctx.lineWidth * 1.6]);
      ring(px, py, r, clamp01(age / 0.3), i);
      ctx.setLineDash([]);
      if (index === 0) {
        // The tick badge.
        const b = easeOutBack(clamp01((age - 0.18) / 0.3));
        if (b > 0) {
          const bx = px + r * 0.82;
          const by = py - r * 0.82;
          const br = Math.max(5.5, ringR * 0.42) * b;
          ctx.fillStyle = accent;
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = Math.max(1.4, br * 0.28);
          tick(bx, by, br * 1.05);
        }
      }
    });

    // The hint: a soft pulse on one point (on the 1950 plate).
    if (index === 0 && hintIndex >= 0 && foundAt[hintIndex] < 0) {
      const age = t - hintAt;
      if (age < 2.4) {
        const pt = nine[hintIndex];
        const px = -ps / 2 + pt.u * ps;
        const py = plateTop + pt.v * ps;
        for (let k = 0; k < 2; k++) {
          const q = (age - k * 0.6) / 1.2;
          if (q < 0 || q > 1) continue;
          ctx.strokeStyle = withAlpha(accent, 0.75 * (1 - q));
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(px, py, ringR * (0.6 + q * 1.4), 0, Math.PI * 2);
          ctx.stroke();
        }
        const glow = ctx.createRadialGradient(px, py, 0, px, py, ringR * 1.2);
        glow.addColorStop(0, withAlpha(accent, 0.32 * (1 - age / 2.4)));
        glow.addColorStop(1, withAlpha(accent, 0));
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(px, py, ringR * 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Misses: a small X that fades.
    misses.forEach((m) => {
      if (m.card !== index) return;
      const age = (t - m.at) / 0.8;
      const px = -ps / 2 + m.u * ps;
      const py = plateTop + m.v * ps;
      const s = Math.max(6, ps * 0.03) * easeOutBack(clamp01(age * 3));
      ctx.strokeStyle = withAlpha(MISS, 1 - age);
      ctx.lineWidth = Math.max(2.2, cw * 0.013);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px - s, py - s);
      ctx.lineTo(px + s, py + s);
      ctx.moveTo(px + s, py - s);
      ctx.lineTo(px - s, py + s);
      ctx.stroke();
    });

    ctx.restore();
  };

  const drawTitle = () => {
    if (titleY < 0) return;
    const a =
      clamp01((t - roundStart) / 0.5) * (exitAt >= 0 ? 1 - clamp01((t - exitAt) / EXIT) : 1);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = font(800, 13);
    ctx.letterSpacing = '1.6px';
    const label = `LEVEL ${round + 1}`;
    const text = 'FIND THE 9 LIGHTS MISSING IN 1952';
    const lw = ctx.measureText(label).width + 20;
    const tw = ctx.measureText(text).width;
    const total = lw + 12 + tw;
    const x0 = middle.x - total / 2;
    ctx.fillStyle = withAlpha(accent, 0.16);
    rounded(ctx, x0, titleY - 12, lw, 24, 12);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillText(label, x0 + lw / 2, titleY + 0.5);
    ctx.fillStyle = 'rgba(238, 241, 244, 0.72)';
    ctx.textAlign = 'left';
    ctx.fillText(text, x0 + lw + 12, titleY + 0.5);
    ctx.letterSpacing = '0px';
    ctx.restore();
  };

  const drawClock = (x: number, y: number, r: number) => {
    ctx.strokeStyle = 'rgba(238, 241, 244, 0.7)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - r * 0.6);
    ctx.moveTo(x, y);
    ctx.lineTo(x + r * 0.45, y + r * 0.2);
    ctx.stroke();
  };

  const drawBulb = (x: number, y: number, r: number, lit: number) => {
    ctx.fillStyle = withAlpha('#ffd38a', 0.55 + 0.45 * lit);
    ctx.beginPath();
    ctx.arc(x, y - r * 0.18, r * 0.55, Math.PI * 0.78, Math.PI * 2.22);
    ctx.lineTo(x + r * 0.24, y + r * 0.42);
    ctx.lineTo(x - r * 0.24, y + r * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(238, 241, 244, 0.75)';
    rounded(ctx, x - r * 0.24, y + r * 0.5, r * 0.48, r * 0.14, r * 0.05);
    ctx.fill();
    rounded(ctx, x - r * 0.18, y + r * 0.7, r * 0.36, r * 0.12, r * 0.05);
    ctx.fill();
  };

  const drawHud = () => {
    const count = foundCount();
    const k = hud.k;
    const h = (phone ? 40 : 58) * k;
    const slotR = (phone ? 6.5 : 9) * k;
    const slotGap = (phone ? 5 : 8) * k;
    const slotsW = NINE * slotR * 2 + (NINE - 1) * slotGap;
    const countW = (phone ? 34 : 70) * k;
    const timeW = phone ? 0 : 74 * k;
    const hintR = (phone ? 13 : 18) * k;
    const gap = (phone ? 10 : 18) * k;
    const padX = (phone ? 14 : 20) * k;
    const total =
      padX + countW + gap + slotsW + gap + (timeW ? timeW + gap : 0) + hintR * 2 + padX * 0.6;
    const x0 = hud.x - total / 2;
    const y0 = hud.y - h / 2;
    const a = clamp01((t - roundStart - 0.2) / 0.5);
    ctx.save();
    ctx.globalAlpha = a;
    // Chunky pill.
    ctx.fillStyle = HUD_EDGE;
    rounded(ctx, x0, y0 + 4, total, h, h / 2);
    ctx.fill();
    ctx.fillStyle = HUD;
    rounded(ctx, x0, y0, total, h, h / 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    ctx.stroke();

    let x = x0 + padX;
    // The count.
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    if (phone) {
      ctx.font = font(800, Math.round(16 * k));
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`${count}/9`, x, hud.y + 0.5);
    } else {
      ctx.font = font(700, Math.round(10 * k));
      ctx.letterSpacing = '1.4px';
      ctx.fillStyle = 'rgba(238, 241, 244, 0.55)';
      ctx.fillText('FOUND', x, hud.y - 9 * k);
      ctx.letterSpacing = '0px';
      const last = Math.max(...foundAt);
      const bump = last >= 0 ? 1 + 0.25 * Math.max(0, 1 - (t - last) / 0.3) : 1;
      ctx.save();
      ctx.translate(x, hud.y + 9 * k);
      ctx.scale(bump, bump);
      ctx.font = font(800, Math.round(21 * k));
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`${count}/9`, 0, 0);
      ctx.restore();
    }
    x += countW + gap;

    // Nine slots.
    for (let i = 0; i < NINE; i++) {
      const sx = x + slotR + i * (slotR * 2 + slotGap);
      // Slots fill in the order points are found.
      const order = foundAt
        .map((f, j) => ({ f, j }))
        .filter((o) => o.f >= 0)
        .sort((p, q) => p.f - q.f);
      const at = i < order.length ? order[i].f : -1;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.beginPath();
      ctx.arc(sx, hud.y, slotR, 0, Math.PI * 2);
      ctx.fill();
      if (at >= 0) {
        const pop = easeOutBack(clamp01((t - at - 0.1) / 0.35));
        const shine =
          doneAt >= 0
            ? Math.max(0, Math.sin(clamp01((t - doneAt - i * 0.06) / 0.45) * Math.PI))
            : 0;
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(sx, hud.y, slotR * pop * (1 + shine * 0.3), 0, Math.PI * 2);
        ctx.fill();
        if (pop > 0.5) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = Math.max(1.3, slotR * 0.26);
          ctx.lineCap = 'round';
          tick(sx, hud.y, slotR * 0.95);
        }
      } else {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
    x += slotsW + gap;

    // The time.
    if (timeW) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.fillRect(x - gap / 2, hud.y - h * 0.28, 1, h * 0.56);
      const secs = Math.floor((doneAt >= 0 ? doneAt : t) - roundStart);
      drawClock(x + 9 * k, hud.y, 7.5 * k);
      ctx.font = font(700, Math.round(15 * k));
      ctx.fillStyle = 'rgba(238, 241, 244, 0.9)';
      ctx.fillText(
        `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`,
        x + 22 * k,
        hud.y + 0.5
      );
      x += timeW + gap;
    }

    // The hint button.
    const hx = x + hintR;
    hintButton = { x: hx, y: hud.y, r: hintR };
    const lit = hintIndex >= 0 && t - hintAt < 2.4 ? 1 - (t - hintAt) / 2.4 : 0;
    ctx.fillStyle = lit > 0 ? withAlpha(accent, 0.28 + 0.2 * lit) : 'rgba(255, 255, 255, 0.09)';
    ctx.beginPath();
    ctx.arc(hx, hud.y, hintR, 0, Math.PI * 2);
    ctx.fill();
    drawBulb(hx, hud.y - hintR * 0.05, hintR * 0.95, lit);
    ctx.restore();
  };

  const drawWin = () => {
    if (doneAt < 0) return;
    const age = t - doneAt - 0.35;
    if (age < 0) return;
    const inP = easeOutBack(clamp01(age / 0.45));
    const out = exitAt >= 0 ? clamp01((t - exitAt) / 0.3) : 0;
    const s = inP * (1 - out * 0.2);
    if (s <= 0) return;
    const fs = phone ? 15 : 22;
    ctx.save();
    ctx.globalAlpha = 1 - out;
    ctx.translate(middle.x, middle.y);
    ctx.scale(s, s);
    ctx.font = font(800, fs);
    const text = 'All nine found!';
    const tw = ctx.measureText(text).width;
    const starR = fs * 0.55;
    const w = tw + starR * 2 + fs * 2.2;
    const h = fs * 2.4;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = accentDeep;
    rounded(ctx, -w / 2, -h / 2 + 5, w, h, h / 2);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = accent;
    rounded(ctx, -w / 2, -h / 2, w, h, h / 2);
    ctx.fill();
    // A four-point star.
    const sx = -w / 2 + fs * 1.0 + starR;
    const spin = (1 - clamp01(age / 0.6)) * 1.2;
    ctx.save();
    ctx.translate(sx, 0);
    ctx.rotate(spin);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? starR : starR * 0.36;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, sx + starR + fs * 0.45, 1);
    ctx.restore();
  };

  const drawGhost = () => {
    if (ghost.seen < 0.02) return;
    const pressing =
      ghost.phase === 'press' ? Math.sin(clamp01((t - ghost.since) / PRESS) * Math.PI) : 0;
    const r = (phone ? 11 : 15) * (1 - pressing * 0.25);
    ctx.save();
    ctx.globalAlpha = ghost.seen * 0.95;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.arc(ghost.x, ghost.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  };

  const drawEffects = () => {
    ripples.forEach((rp) => {
      const q = (t - rp.at) / 0.5;
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.7 * (1 - q)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, 10 + q * 26, 0, Math.PI * 2);
      ctx.stroke();
    });
    plusses.forEach((pl) => {
      const q = (t - pl.at) / 0.9;
      ctx.save();
      ctx.globalAlpha = q < 0.6 ? 1 : 1 - (q - 0.6) / 0.4;
      ctx.font = font(800, phone ? 13 : 17);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const y = pl.y - (phone ? 20 : 26) - easeOutBack(clamp01(q * 2)) * 14;
      const x = pl.x + (phone ? 14 : 20);
      const bw = phone ? 26 : 34;
      const bh = phone ? 18 : 23;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetY = 2;
      ctx.fillStyle = accent;
      rounded(ctx, x - bw / 2, y - bh / 2, bw, bh, bh / 2);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('+1', x, y + 0.5);
      ctx.restore();
    });
    if (pointer && t - pointer.at < 3 && ghost.seen < 0.5) {
      const inside = [0, 1].some((i) => {
        const p = toPlate(i, pointer!.x, pointer!.y);
        return onPlate(p.u, p.v);
      });
      if (inside) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 16, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  };

  const draw = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawBackdrop();
    drawTitle();
    drawCard(1);
    drawCard(0);
    drawHud();
    drawEffects();
    drawGhost();
    drawWin();
  };

  const scene: Scene = {
    resize,
    step,
    draw,
    stillAt: 8.1,
    pointer(x, y) {
      pointer = { x, y, at: t };
      const inside = [0, 1].some((i) => {
        const p = toPlate(i, x, y);
        return onPlate(p.u, p.v);
      });
      if (inside) lastInput = t;
    },
    pointerOut() {
      pointer = null;
    },
    tap(x, y) {
      if (Math.hypot(x - hintButton.x, y - hintButton.y) <= hintButton.r + 6) {
        lastInput = t;
        showHint();
        return;
      }
      if (doneAt >= 0) return;
      for (const index of [0, 1]) {
        const p = toPlate(index, x, y);
        if (!onPlate(p.u, p.v)) continue;
        lastInput = t;
        const reach = Math.max(24 / ps, 0.06);
        let best = -1;
        let bestD = Infinity;
        nine.forEach((pt, i) => {
          const d = Math.hypot(pt.u - p.u, pt.v - p.v);
          if (d < reach && d < bestD) {
            bestD = d;
            best = i;
          }
        });
        if (best >= 0) {
          if (foundAt[best] < 0) {
            ripples.push({ x, y, at: t });
            find(best);
          }
        } else {
          misses.push({ card: index, u: p.u, v: p.v, at: t });
          cards[index].shakeAt = t;
        }
        return;
      }
    },
  };

  deal();
  return play(canvas, scene, options);
};
