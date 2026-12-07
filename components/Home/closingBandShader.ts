import { SHADER_COMMON, type BackdropShader } from '@/components/Auth/takeover/backdropShaders';

/**
 * The homepage's closing band: long waves of signal, gathered behind the words
 * and spreading toward the edges, with warm pulses racing right along them.
 * Near the mouse (`uPointer`) the waves bend toward it.
 */
const SIGNAL = `
vec3 shade(vec2 fc) {
  vec2 uv = (fc - 0.5 * uRes) / uRes.y;
  float t = uTime;
  float halfW = 0.5 * uRes.x / uRes.y;
  float px = 1.0 / uRes.y;
  vec2 pp = (uPointer.xy - 0.5 * uRes) / uRes.y;
  vec3 col = vec3(0.0012, 0.0018, 0.006);
  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    float h1 = hash11(fi + 0.37), h2 = hash11(fi * 2.13 + 5.1), h3 = hash11(fi * 4.71 + 2.9);
    float k = mix(1.4, 3.6, h1);
    float amp = mix(0.06, 0.17, h2);
    float drift = mix(0.25, 0.6, h3);
    // Gathered behind the words, spreading toward the edges.
    float spread = mix(0.4, 1.0, smoothstep(0.2, halfW, abs(uv.x)));
    float y0 = (fi - 3.0) * 0.05 * spread;
    float a1 = uv.x * k - t * drift + fi * 1.7;
    float a2 = uv.x * k * 0.47 + t * drift * 0.6 + fi;
    float y = y0 + amp * spread * (sin(a1) + 0.5 * sin(a2));
    float slope = amp * spread * k * (cos(a1) + 0.235 * cos(a2));
    float dx = (uv.x - pp.x) * 3.2;
    float pull = 0.45 * uPointer.z * exp(-dx * dx);
    y = mix(y, pp.y, pull);
    float d = abs(uv.y - y) / px / sqrt(1.0 + slope * slope * (1.0 - pull));
    vec3 tint = mix(vec3(0.12, 0.32, 1.0), vec3(0.2, 0.8, 1.0), h1);
    col += tint * (exp(-d * d / 2.5) * 0.5 + exp(-d / 14.0) * 0.06);
    // A pulse: a bright head with a long tail, crossing and coming round again.
    float span = 2.0 * halfW + 1.2;
    float head = mod(t * mix(0.55, 1.1, h2) + h3 * span, span) - halfW - 0.6;
    float behind = head - uv.x;
    float tail = behind >= 0.0 ? exp(-behind * mix(2.2, 4.5, h1)) : exp(behind * 140.0);
    col += vec3(1.0, 0.72, 0.36) * tail * (exp(-d * d / 3.0) * 1.5 + exp(-d / 10.0) * 0.16);
  }
  return tonemap(col * 1.25) + grain(fc, t) * 0.012;
}
`;

export const CLOSING_BAND_SHADER: BackdropShader = {
  id: 'signal',
  source: SHADER_COMMON + SIGNAL,
  maxPixelRatio: 1.5,
};
