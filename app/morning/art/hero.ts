import { play, type HeroStart } from './scene';

// A single phone in morning light. Both illustrative traces share one playhead.
export const createHero: HeroStart = (canvas, options) => {
  const c = canvas.getContext('2d');
  if (!c) throw new Error('Canvas unavailable');
  const { text, accent, ground, ink2, ground2 } = options;
  let cx = 0,
    cy = 0,
    scale = 1,
    dpr = 1,
    time = 0;
  let hover: number | null = null;
  const tilt = () => 0.16 + 0.035 * Math.sin(time * 1.4);
  function rect(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    fill: string | CanvasGradient
  ) {
    if (!c) return;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = fill;
    c.fill();
  }
  function disk(x: number, y: number, r: number, fill: string | CanvasGradient) {
    if (!c) return;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
  }
  const gradient = (x: number, y: number, X: number, Y: number, ...colors: string[]) => {
    const g = c.createLinearGradient(x, y, X, Y);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  };
  return play(
    canvas,
    {
      stillAt: 2,
      resize(w, h, ratio, screen) {
        dpr = ratio;
        const phone = w < 768;
        cx = w * (phone ? 0.5 : 0.768);
        cy = phone ? screen * 0.14 : h * 0.54;
        scale = phone
          ? Math.min(w / 570, (screen * 0.245) / 520)
          : Math.min((w * 0.43) / 480, (h * 0.68) / 530);
      },
      step(dt) {
        time += dt;
      },
      pointer(x, y) {
        const localX = ((x - cx) * Math.cos(tilt()) + (y - cy) * Math.sin(tilt())) / scale;
        hover =
          Math.abs(localX) < 205 && Math.abs(y - cy) < scale * 265
            ? Math.min(1, Math.max(0, (localX + 96) / 192))
            : null;
      },
      pointerOut() {
        hover = null;
      },
      draw() {
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, canvas.width, canvas.height);
        c.setTransform(scale * dpr, 0, 0, scale * dpr, cx * dpr, cy * dpr);
        // Sunrise and long bands of light behind the glass.
        const sky = c.createRadialGradient(0, -30, 60, 0, -30, 308);
        sky.addColorStop(0, '#ffc49c');
        sky.addColorStop(0.55, '#ffcfb777');
        sky.addColorStop(1, ground + '00');
        disk(0, -30, 310, sky);
        const horizon = 65;
        c.save();
        c.beginPath();
        c.rect(-260, -250, 520, 315);
        c.clip();
        disk(
          -12,
          48 + 8 * Math.cos(time * 0.45),
          209,
          gradient(0, -170, 0, 65, '#fffdf0', '#ffdab1', '#ff9572')
        );
        c.restore();
        for (let i = 0; i < 10; i++) {
          const span = 253 - i * 9 + 12 * Math.sin(i * 4 + time * 0.6);
          c.globalAlpha = 0.52 - i * 0.05;
          rect(
            -span,
            horizon + 4 + i * 10,
            2 * span,
            5 - i * 0.36,
            3,
            gradient(-span, 0, span, 0, ground + '00', '#ffa687', ground + '00')
          );
        }
        c.globalAlpha = 1;
        c.save();
        c.translate(3, 247);
        c.scale(1, 0.095);
        const shade = c.createRadialGradient(0, 0, 0, 0, 0, 165);
        shade.addColorStop(0, text + '55');
        shade.addColorStop(1, text + '00');
        disk(0, 0, 165, shade);
        c.restore();
        c.translate(0, 5 * Math.sin(time * 1.4));
        c.rotate(tilt());
        const rim = gradient(0, -230, 0, 230, text, '#fff', ink2, text, ink2, '#fff', text);
        rect(-129, -229, 249, 468, 44, rim);
        rect(-132, -118, 5, 36, 2, ink2);
        rect(-132, -67, 5, 36, 2, ink2);
        rect(119, -85, 5, 58, 2, text);
        rect(
          -123,
          -234,
          245,
          468,
          43,
          gradient(-115, -218, 130, 208, '#fff', ink2, text, '#fff', ink2)
        );
        rect(-120, -231, 239, 462, 41, text);
        rect(
          -112,
          -223,
          223,
          446,
          34,
          gradient(15, -220, -20, 170, ink2, ground2, '#ffceb1', '#fff5e8', ground)
        );
        rect(-33, -215, 66, 17, 10, text);
        disk(23, -207, 4, '#53446c');
        disk(24, -208, 1.7, ink2);
        rect(-38, 208, 76, 4, 2, text);
        // The sun over the horizon becomes the morning icon on the display.
        c.lineWidth = 3;
        c.lineCap = 'round';
        c.strokeStyle = accent;
        c.beginPath();
        c.arc(0, -123, 25, Math.PI, 2 * Math.PI);
        c.fillStyle = '#ff8256';
        c.fill();
        c.stroke();
        for (let i = 0; i <= 8; i++) {
          const a = (Math.PI * i) / 8;
          c.beginPath();
          c.moveTo(35 * Math.cos(a), -123 - 35 * Math.sin(a));
          c.lineTo(44 * Math.cos(a), -123 - 44 * Math.sin(a));
          c.stroke();
        }
        rect(-55, -124, 110, 3, 2, accent);
        rect(-29, -115, 58, 3, 2, accent);
        rect(-15, -106, 30, 3, 2, accent);
        const cursor = hover ?? 0.5 + 0.48 * Math.sin(time * 0.85);
        const pos = -96 + 192 * cursor;
        rect(-101, -78, 202, 246, 23, '#ffffffad');
        rect(pos - 1, -63, 2, 214, 1, text + '88');
        for (let i = 0; i < 2; i++) {
          const mid = -11 + 115 * i,
            color = i ? accent : '#65509a';
          const wave = (x: number) =>
            mid +
            Math.sin(x * (i ? 0.137 : 0.194) - time * 2) *
              (27 + 9 * Math.sin(0.057 * x + 1)) *
              Math.min(1, (96 - Math.abs(x)) / 22);
          for (let j = -1; j <= 1; j++) rect(-92, mid + j * 36, 184, 1, 0, ink2 + '35');
          c.beginPath();
          for (let x = -96; x <= 96; x++) c.lineTo(x, wave(x));
          c.lineWidth = 4;
          c.strokeStyle = color;
          c.stroke();
          const y = wave(pos);
          disk(pos, y, hover === null ? 12 : 20, color + '33');
          disk(pos, y, 8, '#fff');
          disk(pos, y, 5.5, color);
        }
      },
    },
    options
  );
};
