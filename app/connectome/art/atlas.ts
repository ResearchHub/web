import { paint } from './paint';
import type { HeroOptions } from './scene';

/** The creases and registration grid of a folded paper atlas. */
export function atlas(ctx: CanvasRenderingContext2D, colors: HeroOptions) {
  const { text, ground2: white, ink2: blue, ground } = colors;
  const { line, fill, stroke } = paint(ctx);
  for (let i = 0; i < 3; i++) {
    const x = -222 + i * 148;
    const y = i === 1 ? -188 : -154;
    const fold = i === 1 ? 34 : -34;
    const leaf = new Path2D(`M${x} ${y} l148 ${fold} v342 l-148 ${-fold}Z`);
    fill(
      leaf,
      i === 1 ? line(x, 0, x + 148, 0, ground, blue + '54') : line(x, 0, x + 148, 0, ground, white)
    );
    stroke(leaf, blue + '66', 1.5);
    ctx.save();
    ctx.clip(leaf);
    for (let n = -200; n <= 200; n += 24) {
      stroke(`M-230 ${n}h460 M${n} -200v400`, blue + '24', 1);
    }
    ctx.restore();
  }
  stroke('M-194 -104v-29l30 -7 M194 104v29l-30 7', text + '9e', 3);
}
