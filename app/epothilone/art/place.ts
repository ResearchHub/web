/**
 * The space the layout leaves the hero's figure, in CSS pixels of its
 * canvas: right of the text from tablet up, and the top of the first screen
 * on a phone (`screen` is how much of the canvas's height the first screen
 * shows). Every candidate figure fits itself inside this box, so none needs
 * a scrim behind the text.
 */
export interface FigureBox {
  left: number;
  right: number;
  top: number;
  bottom: number;
  phone: boolean;
}

export function figureBox(width: number, height: number, screen: number): FigureBox {
  if (width < 768) {
    return {
      left: 0.02 * width,
      right: 0.98 * width,
      top: 0.09 * screen,
      bottom: 0.385 * screen,
      phone: true,
    };
  }
  const column = Math.min(780, 0.58 * width);
  return {
    left: column + 0.01 * width,
    right: width - Math.max(18, 0.022 * width),
    top: Math.max(76, 0.09 * height),
    bottom: height - Math.max(22, 0.035 * height),
    phone: false,
  };
}
