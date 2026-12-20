/** Canvas drawing primitives, in the illustration's local coordinates. */
type Paint = string | CanvasGradient;
export function paint(ctx: CanvasRenderingContext2D) {
  const stops = (g: CanvasGradient, colors: string[]) => {
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  };
  const line = (x: number, y: number, u: number, v: number, ...colors: string[]) =>
    stops(ctx.createLinearGradient(x, y, u, v), colors);
  const light = (x: number, y: number, r: number, ...colors: string[]) =>
    stops(ctx.createRadialGradient(x, y, 0, x, y, r), colors);
  const ellipse = (x: number, y: number, w: number, h = w, angle = 0) => {
    const p = new Path2D();
    p.ellipse(x, y, w, h, angle, 0, Math.PI * 2);
    return p;
  };
  const fill = (shape: Path2D | string, color: Paint) => {
    ctx.fillStyle = color;
    ctx.fill(typeof shape === 'string' ? new Path2D(shape) : shape);
  };
  const stroke = (shape: Path2D | string, color: Paint, width: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke(typeof shape === 'string' ? new Path2D(shape) : shape);
  };
  const shadow = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w, h);
    fill(ellipse(0, 0, 1), light(0, 0, 1, color, color.slice(0, 7) + '00'));
    ctx.restore();
  };
  return { line, light, ellipse, fill, stroke, shadow };
}
