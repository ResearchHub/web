import { paint } from './paint';
import type { HeroOptions } from './scene';

export function slides(ctx: CanvasRenderingContext2D, colors: HeroOptions, spread: number) {
  const { text, ground2: white, ink2: blue, ground } = colors;
  const { line, fill, stroke } = paint(ctx);
  for (let i = 2; i >= 0; i--) {
    const x = -203 + i * spread;
    const y = -166 - i * spread * 0.8;
    const plate = new Path2D();
    plate.roundRect(x, y, 406, 332, 24);
    fill(plate, line(x, y, x + 406, y + 332, white, ground, blue + '73'));
    stroke(plate, line(x, y, x + 360, y + 330, white, blue, white, blue), 7);
    stroke(plate, blue + '82', 1.5);
    stroke(`M${x + 24} ${y + 49} v-23 h23 M${x + 382} ${y + 284} v23 h-23`, text + '66', 3);
  }
}

export function scanner(ctx: CanvasRenderingContext2D, colors: HeroOptions, x: number) {
  const { accent, ground2: white } = colors;
  const { line, fill, stroke } = paint(ctx);
  const beam = new Path2D();
  beam.roundRect(x - 34, -153, 36, 306, 3);
  fill(beam, line(x - 34, 0, x, 0, accent + '00', accent + '62'));
  stroke(`M${x} -146V146`, accent, 5);
  stroke(`M${x} -146V146`, white, 1.5);
}
