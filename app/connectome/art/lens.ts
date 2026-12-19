import { paint } from './paint';
import type { HeroOptions } from './scene';

/** A convex lens with a cobalt enamel handle, resting on the table. */
export function lens(
  ctx: CanvasRenderingContext2D,
  colors: HeroOptions,
  phone: boolean,
  active: number
) {
  const { text, ground2: white, ink2: blue, ground } = colors;
  const { line, light, ellipse, fill, stroke } = paint(ctx);
  ctx.save();
  ctx.rotate(phone ? 0.68 : 0.48);
  const end = phone ? 301 : 406;
  const grip = new Path2D();
  grip.roundRect(-33, 234, 66, end - 234, 23);
  fill('M-21 188H21V264H-21Z', line(-21, 0, 21, 0, text, white, blue, text));
  fill(grip, line(-34, 0, 34, 0, text, blue, blue, text, text));
  stroke(grip, text, 2);
  stroke('M-14 250V' + (end - 23), line(0, 250, 0, end, white + 'bc', white + '00'), 5);
  stroke('M-32 254H32', line(-32, 0, 32, 0, blue, white, blue, text), 6);
  stroke('M-32 262H32', text + '96', 2);
  ctx.restore();

  fill(ellipse(4, 9, 209), line(-199, 50, 187, -88, blue, text, blue, text));
  fill(ellipse(0, 0, 210), line(-118, -175, 152, 159, white, blue, white, blue, text));
  stroke(ellipse(0, 0, 209), blue + '92', 2);
  fill(ellipse(0, 0, 198), line(-94, -175, 94, 175, text, blue, white));
  fill(ellipse(0, 0, 191), light(-35, -58, 255, white, ground, ground, blue + 'ae'));
  stroke(ellipse(0, 0, 191), white + 'ba', 2 + active * 4);
  stroke('M-172 -49 A179 179 0 0 1 -43 -174', white, 9);
  stroke('M-9 -179 A179 179 0 0 1 37 -175', white, 6);
  stroke('M170 58 A179 179 0 0 1 47 173', white + 'b3', 5);
  fill('M-175 -18 A176 176 0 0 1 77 -158 Q-98 -140 -175 -18', white + 'ae');
}
