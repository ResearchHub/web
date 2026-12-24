const C = {
  paper: '#f4ede0',
  ink: '#1d1b2c',
  blue: '#3971ff',
  pink: '#e8336f',
  indigo: '#2b2275',
  gold: '#ffc83d',
  white: '#fffaf2',
};
const HEAD = [
  [0.04, -0.5],
  [0.2, -0.47],
  [0.33, -0.38],
  [0.4, -0.22],
  [0.4, -0.05],
  [0.34, 0.1],
  [0.27, 0.2],
  [0.25, 0.32],
  [0.27, 0.48],
  [0.31, 0.66],
  [0.12, 0.7],
  [-0.05, 0.66],
  [-0.05, 0.48],
  [-0.08, 0.3],
  [-0.16, 0.25],
  [-0.215, 0.205],
  [-0.235, 0.155],
  [-0.24, 0.115],
  [-0.225, 0.09],
  [-0.25, 0.065],
  [-0.248, 0.03],
  [-0.268, 0],
  [-0.322, -0.04],
  [-0.285, -0.13],
  [-0.262, -0.195],
  [-0.278, -0.25],
  [-0.262, -0.335],
  [-0.2, -0.42],
  [-0.1, -0.48],
];
function smoothD(pts) {
  const n = pts.length;
  let d = `M${pts[0]}`;
  for (let i = 0; i < n; i++) {
    const a = pts[(i - 1 + n) % n],
      b = pts[i],
      c = pts[(i + 1) % n],
      e = pts[(i + 2) % n];
    d += `C${b[0] + (c[0] - a[0]) / 6} ${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6} ${c[1] - (e[1] - b[1]) / 6} ${c[0]} ${c[1]}`;
  }
  return d + 'Z';
}
function headD(cx, cy, H) {
  return smoothD(HEAD.map(([x, y]) => [cx + x * H, cy + y * H]));
}
// Two interfering waves as halftone dots, one ink each; where crests meet they overprint.
function waves(g, inside, box, cell, s1, s2, lam, angle = -0.3) {
  const ca = Math.cos(angle),
    sa = Math.sin(angle),
    [x0, y0, x1, y1] = box,
    cx = (x0 + x1) / 2,
    cy = (y0 + y1) / 2,
    n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2 / cell);
  g.save();
  g.globalCompositeOperation = 'multiply';
  for (const [col, s, sh] of [
    [C.blue, s1, -0.16],
    [C.pink, s2, 0.16],
  ]) {
    g.fillStyle = col;
    g.beginPath();
    for (let i = -n; i <= n; i++)
      for (let j = -n; j <= n; j++) {
        const x = cx + i * cell * ca - j * cell * sa,
          y = cy + i * cell * sa + j * cell * ca;
        if (!inside(x, y)) continue;
        const r = Math.hypot(x - s[0], y - s[1]),
          v = 0.5 + 0.5 * Math.cos((r / lam) * Math.PI * 2),
          R = cell * 0.56 * Math.pow(v, 0.8);
        if (R < 0.6) continue;
        g.moveTo(x + sh * cell + R, y);
        g.arc(x + sh * cell, y, R, 0, 7);
      }
    g.fill();
  }
  g.restore();
}
// Seeded noise
function rng(s) {
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
