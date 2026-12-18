import type { DaylightId } from './heroes';
import { play, type HeroStart, type Scene } from './scene';
import { atlas } from './atlas';
import { lens } from './lens';
import { slides, scanner } from './slides';
import { drawShrew } from './porcelain';
import { drawWiring, nearestRoute } from './wiring';
import { paint } from './paint';

function place(width: number, height: number) {
  const phone = width < 768;
  const left = phone ? 0 : Math.min(780, width * 0.58) - Math.min(48, width * 0.035);
  const top = phone ? 62 : 78;
  const bottom = phone ? height - 8 : height - 38;
  const w = phone ? 864 : 660;
  const h = phone ? 484 : 654;
  const scale = Math.min((width - left) / w, (bottom - top) / h);
  return {
    phone,
    scale,
    w,
    h,
    x: left + (width - left - w * scale) / 2,
    y: top + (bottom - top - h * scale) / 2,
    cx: phone ? 239 : 264,
    cy: phone ? 221 : 229,
    sx: phone ? 414 : 213,
    sy: phone ? 249 : 388,
  };
}

/** The same model and the same map, viewed through three different instruments. */
export function daylightHero(id: DaylightId): HeroStart {
  return (canvas, colors) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    const mapScale = 0.94;
    const { shadow } = paint(ctx);
    let box: ReturnType<typeof place>;
    let ratio = 1;
    let time = 0;
    let selected: number | null = null;
    let started = 0;
    let pointing = false;
    let target = 0;
    let scan = 0;
    let curious = false;
    let lift = 0;
    let tilt = 0;
    let gaze = 0;
    const scene: Scene = {
      stillAt: 1.75,
      resize(width, height, dpr) {
        ratio = dpr;
        box = place(width, height);
        if (colors.touch) scene.pointer?.(colors.touch.x * width, colors.touch.y * height);
      },
      pointer(px, py) {
        const { x, y, scale, cx, cy, sx, sy } = box;
        const u = (px - x) / scale;
        const v = (py - y) / scale;
        const dx = u - cx;
        const dy = v - cy;
        curious = Math.hypot((u - sx - 187) / 197, (v - sy - 111) / 112) < 1;
        const over =
          id === 'lens' ? Math.hypot(dx, dy) < 210 : Math.abs(dx) < 209 && Math.abs(dy) < 170;
        if (!over && !curious) {
          scene.pointerOut?.();
          return;
        }
        pointing = true;
        canvas.style.cursor = 'pointer';
        gaze = Math.max(-0.14, Math.min(0.16, (sy + 80 - v) / 2100));
        target = Math.max(-162, Math.min(162, dx));
        const route = curious ? 4 : nearestRoute(ctx, dx / mapScale, dy / mapScale);
        if (selected !== route) started = time;
        selected = route;
      },
      pointerOut() {
        canvas.style.cursor = '';
        curious = false;
        pointing = false;
        gaze = 0;
      },
      step(dt) {
        time += dt;
        // Finish a trace even when the pointer crosses the lens quickly.
        if (!pointing && time - started > 1.8) selected = null;
        const ease = 1 - Math.exp(-dt * 10);
        lift += (Number(curious) - lift) * ease;
        tilt += (gaze - tilt) * ease;
        const sweep = -162 * Math.cos(((time + 1.3) * Math.PI) / 3.5);
        scan += ((selected == null ? sweep : target) - scan) * ease;
      },
      draw() {
        const { x, y, scale, w, h, cx, cy, sx, sy, phone } = box;
        ctx.setTransform(scale * ratio, 0, 0, scale * ratio, x * ratio, y * ratio);
        // Leave the text column untouched on wide screens.
        ctx.clearRect(-w * 0.14, -h * 0.16, w * 1.28, h * 1.32);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        shadow(w / 2, h / 2, w * 0.62, h * 0.64, colors.ink2 + '3c');
        shadow(w / 2, sy + 206, w * 0.55, 49, colors.ink2 + '50');
        const cycle = (time + 0.7) / 3.4;
        const elapsed = selected == null ? (cycle % 1) * 3.4 : time - started;
        const progress = Math.min(1, 0.08 + elapsed / (selected == null ? 2.6 : 1.15));
        const active = selected == null ? 0 : Math.min(1, elapsed * 6);
        ctx.save();
        ctx.translate(cx, cy);
        if (id === 'lens') {
          shadow(phone ? -198 : -178, sy + 206 - cy, 75, 15, colors.text + '55');
          lens(ctx, colors, phone, active);
        } else if (id === 'slides') {
          slides(ctx, colors, 24 - 12 * Math.sin(time * 0.93) - 9 * active);
        } else {
          atlas(ctx, colors);
        }
        ctx.save();
        ctx.scale(mapScale, mapScale);
        drawWiring(
          ctx,
          colors,
          selected ?? Math.floor(cycle),
          progress,
          id === 'slides' ? scan / mapScale : undefined
        );
        ctx.restore();
        if (id === 'slides') scanner(ctx, colors, scan);
        ctx.restore();
        ctx.save();
        ctx.translate(sx, sy);
        drawShrew(ctx, colors, time, tilt, lift);
        ctx.restore();
      },
    };
    return play(canvas, scene, colors);
  };
}
