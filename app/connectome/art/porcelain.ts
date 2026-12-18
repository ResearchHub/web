import { paint } from './paint';
import type { HeroOptions } from './scene';

/** Small porcelain Etruscan shrew in profile. The nose follows the trace. */
export function drawShrew(
  ctx: CanvasRenderingContext2D,
  { ground2: white, ground, text, ink2, porcelain, blush }: HeroOptions,
  time: number,
  tilt: number,
  curious: number
) {
  const { line, light, fill, stroke, ellipse, shadow } = paint(ctx);
  const pearl = (x: number, y: number, r: number) =>
    light(x, y, r, white, porcelain, ground, ink2 + '96', text);
  shadow(238, 209, 228, 30, text + '46');
  shadow(222, 205, 154, 12, text + '61');

  // The tail curls back around the feet.
  const tail = 'M309 165 C415 114 452 215 368 217 Q336 218 316 213';
  stroke(tail, line(370, 159, 381, 223, blush, porcelain, blush), 9);
  stroke(tail, white + '99', 2.5);

  const paw = (x: number, y: number) => {
    fill(ellipse(x, y, 29, 12, -0.16), line(x, y - 10, x, y + 13, porcelain, blush, text));
    fill(ellipse(x - 12, y - 5, 7, 2, -0.22), white + 'af');
  };
  paw(119, 193);
  paw(270, 193);

  ctx.save();
  ctx.translate(0, 202);
  ctx.scale(1, 1 + Math.sin(time * 1.65) * 0.012);
  ctx.translate(0, -202);
  const body =
    'M111 150 C120 87 176 36 244 37 C316 38 361 88 358 147 C355 203 298 206 217 203 Q101 202 111 150Z';
  fill(body, ground);
  fill(body, pearl(219, 54, 196));
  fill(body, line(252, 120, 306, 212, text + '00', text + '48'));
  stroke('M212 43 Q275 26 319 69', white + 'bb', 3);
  fill(ellipse(266, 51, 20, 5, 0.25), white + 'ce');
  shadow(155, 132, 97, 73, text + '77');
  ctx.restore();
  paw(154, 202);
  paw(300, 202);

  ctx.save();
  ctx.translate(143, 115);
  ctx.rotate(tilt + 0.014 * Math.sin(time * 2) + curious * 0.078);
  ctx.translate(-143, -115);
  // Far ear and a continuous, gently tapered snout.
  fill(ellipse(117, 47, 32, 39, -0.4), line(85, 20, 136, 63, white, blush, text));
  const head =
    'M3 65 C73 78 72 21 143 20 C198 19 229 65 217 121 C207 168 147 194 91 158 C57 137 53 108 3 78Z';
  fill(head, ground);
  fill(head, pearl(114, 43, 162));
  fill(head, light(48, 112, 121, porcelain, porcelain + 'ce', porcelain + '00'));
  stroke('M49 62 C79 56 94 22 139 23', white, 3);
  fill(ellipse(114, 34, 15, 4, -0.38), white);
  shadow(168, 98, 61, 51, text + '58');

  ctx.save();
  ctx.translate(187, 62);
  ctx.rotate(0.5 + curious * Math.sin(time * 7) * 0.1);
  fill(ellipse(0, 0, 43, 49), pearl(-16, -23, 94));
  fill(ellipse(-2, -1, 32, 38), light(2, 12, 60, porcelain, blush, blush));
  stroke('M-31 -8 Q-26 -42 3 -38', white + 'de', 3);
  fill(ellipse(-7, 18, 18, 11, 0.3), line(0, 8, 0, 30, white, porcelain, blush));
  ctx.restore();

  shadow(121, 117, 33, 22, blush + 'ca');
  ctx.save();
  ctx.translate(99, 85);
  const blink = Math.max(0, Math.cos((time - 3.2) * 1.23) * 100 - 99);
  ctx.scale(1, 1 - 0.94 * blink);
  fill(ellipse(0, 0, 15, 16), light(-4, -6, 18, ink2, text, text));
  fill(ellipse(-5, -6, 4.8), white);
  fill(ellipse(6, 6, 2.3), white + 'bc');
  ctx.restore();
  stroke('M38 99 Q48 110 63 101', text + 'a6', 2.6);
  stroke(
    'M52 82 Q27 65 -15 54 M47 87 Q8 78 -30 92 M52 91 Q18 91 -6 118',
    line(-29, 85, 49, 85, text + '38', text + '92'),
    1.7
  );
  ctx.translate(0, Math.sin(time * 7) * (1 + curious));
  fill(ellipse(2, 69, 12, 10, 0.3), light(-1, 64, 17, porcelain, blush, text));
  fill(ellipse(-1, 64, 4, 2), white);
  ctx.restore();
}
