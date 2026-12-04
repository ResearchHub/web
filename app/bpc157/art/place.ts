/**
 * The box the hero's layout leaves the figure, shared by every option so
 * the scrims work for all of them: right of the text column (which takes
 * 58% of the width) from tablet up, and on a phone the top of the first
 * screen, above where the text starts (`screen` is how much of the canvas
 * the first screen shows; the canvas runs on below it).
 */
export interface FigureBox {
  l: number;
  r: number;
  t: number;
  b: number;
}

export function figureBox(width: number, height: number, screen: number): FigureBox {
  if (width < 768) return { l: 0.05 * width, r: 0.95 * width, t: 0.075 * screen, b: 0.35 * screen };
  return { l: 0.585 * width, r: 0.975 * width, t: 0.12 * height, b: 0.86 * height };
}
