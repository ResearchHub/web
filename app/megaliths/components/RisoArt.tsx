'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { wallStones } from '../art/riso-wall';
import { cn } from '@/utils/styles';

/**
 * The two inks of the print: a deep purple and a warm orange, overprinting
 * to brown where they meet. The page's own tokens (`megaliths.css`) are
 * drawn from the same two, so keep them in step.
 */
export const RISO_DARK = '#5b4a9b';
export const RISO_BRIGHT = '#ff7a59';
const PAPER = '#f6f1ea';

/** The print is 1600×1000: the sun and a Giza pyramid on the right, a wall of fitted stones along the bottom. */
const WALL_TOP = 830;
const WIDE_VIEW = '0 0 1600 1000';
/**
 * On a phone, frame the pyramid and the sun: the whole height from just
 * above the apex and the birds (`TALL_TOP`) to the wall's foot, so the
 * apex is never cut, as wide as the box's shape allows, centred on the
 * pyramid and kept inside the print.
 */
const TALL_TOP = 100;
const TALL_CENTRE = 1100;
const tallView = (width: number, height: number) => {
  const h = 1000 - TALL_TOP;
  const w = Math.min(1600, (h * width) / Math.max(1, height));
  const x = Math.min(1600 - w, Math.max(0, TALL_CENTRE - w / 2));
  return `${x.toFixed(1)} ${TALL_TOP} ${w.toFixed(1)} ${h}`;
};

/** Paper tooth, as a tiled noise image. */
const GRAIN = `url("data:image/svg+xml;utf8,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.2  0 0 0 0 0.18  0 0 0 0 0.15  0 0 0 0.28 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>"
)}")`;

type Fill = 'bright-lo' | 'bright-hi' | 'dark-lo' | 'none';

/**
 * The hero's figure as a two-ink risograph print: the sun, a pyramid on
 * the Giza plateau and a wall of fitted stones, each ink its own layer,
 * a touch off register. The grain re-rolls a few times a second like
 * stop-motion, and the pointer pulls the two inks apart. With reduced
 * motion (or `?megaliths-motion=reduce`) it is one still print; with
 * `?megaliths-art=off` the hero keeps its plain ground.
 *
 * From tablet up it fills the hero and sits to the right of the words; on
 * phones it sits under the top bar, above them.
 */
export function RisoArt({ underTabs = false }: { underTabs?: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const hostRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const brightRef = useRef<SVGGElement>(null);
  const darkRef = useRef<SVGGElement>(null);
  const sunRef = useRef<SVGGElement>(null);
  const turbRefs = useRef<(SVGFETurbulenceElement | null)[]>([]);
  const [off, setOff] = useState(false);

  const stones = useMemo(
    () =>
      wallStones(22, 31, 1600, 1000 - WALL_TOP).map((poly, i) => ({
        d: `M${poly.map(([x, y]) => `${x.toFixed(1)},${(y + WALL_TOP).toFixed(1)}`).join('L')}Z`,
        fill: (i % 5 === 1
          ? 'bright-hi'
          : i % 4 === 0
            ? 'bright-lo'
            : i % 3 === 0
              ? 'dark-lo'
              : 'none') as Fill,
      })),
    []
  );

  useEffect(() => {
    const host = hostRef.current;
    const svg = svgRef.current;
    if (!host || !svg) return;
    const q = new URLSearchParams(window.location.search);
    if (q.get('megaliths-art') === 'off') {
      setOff(true);
      return;
    }
    const still =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      q.get('megaliths-motion') === 'reduce';

    const frame = () => {
      const tall = host.clientWidth < 768;
      svg.setAttribute('viewBox', tall ? tallView(host.clientWidth, host.clientHeight) : WIDE_VIEW);
      // On a phone, if the box is wider than the print allows, crop the
      // wall's foot rather than the apex.
      svg.setAttribute('preserveAspectRatio', tall ? 'xMidYMin slice' : 'xMaxYMax slice');
    };
    frame();
    const sizes = new ResizeObserver(frame);
    sizes.observe(host);
    if (still) return () => sizes.disconnect();

    let visible = true;
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    seen.observe(host);

    // The pointer, eased; with no one pointing, a slow figure-eight.
    let aim: { x: number; y: number } | null = null;
    let idle: ReturnType<typeof setTimeout> | undefined;
    const onPointer = (event: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      aim = Math.abs(x) <= 0.5 && Math.abs(y) <= 0.5 ? { x, y } : null;
      clearTimeout(idle);
      idle = setTimeout(() => (aim = null), 3000);
    };
    window.addEventListener('pointermove', onPointer, { passive: true });

    let raf = 0;
    let last = 0;
    let t = 0;
    let since = 1;
    let seed = 1;
    let ox = 0;
    let oy = 0;
    let nx = 0;
    let ny = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
      last = now;
      if (!visible || document.hidden) return;
      t += dt;
      since += dt;
      if (since > 0.16) {
        since = 0;
        seed = (seed % 97) + 1;
        turbRefs.current.forEach((el, i) => el?.setAttribute('seed', String(seed + i * 11)));
        // Each pull lands a touch off register.
        ox = Math.sin(seed * 12.9) * 1.1;
        oy = Math.cos(seed * 7.3) * 1.1;
      }
      const target = aim ?? { x: 0.32 * Math.sin(t * 0.21), y: 0.22 * Math.sin(t * 0.34 + 1.3) };
      const k = 1 - Math.exp(-dt * 4);
      nx += (target.x - nx) * k;
      ny += (target.y - ny) * k;
      brightRef.current?.setAttribute(
        'transform',
        `translate(${(-nx * 16 + ox).toFixed(2)} ${(-ny * 10 + oy).toFixed(2)})`
      );
      darkRef.current?.setAttribute(
        'transform',
        `translate(${(nx * 10).toFixed(2)} ${(ny * 6).toFixed(2)})`
      );
      sunRef.current?.setAttribute(
        'transform',
        `translate(0 ${(Math.sin(t * 0.25) * 30).toFixed(2)})`
      );
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(idle);
      sizes.disconnect();
      seen.disconnect();
      window.removeEventListener('pointermove', onPointer);
    };
  }, []);

  const p = (name: string) => `${id}-${name}`;
  const halftone = (name: string, color: string, r: number, angle: number) => (
    <pattern
      id={p(name)}
      width="9"
      height="9"
      patternUnits="userSpaceOnUse"
      patternTransform={`rotate(${angle})`}
    >
      <circle cx="4.5" cy="4.5" r={r} fill={color} />
    </pattern>
  );
  /** An ink's roughness: its edges wander and the paper shows through in specks. */
  const rough = (name: string, i: number, scale: number) => (
    <filter id={p(name)} x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence
        ref={(el) => {
          turbRefs.current[i * 2] = el;
        }}
        type="fractalNoise"
        baseFrequency="0.9"
        numOctaves="2"
        seed={i * 2 + 1}
        result="warp"
      />
      <feDisplacementMap
        in="SourceGraphic"
        in2="warp"
        scale={scale}
        xChannelSelector="R"
        yChannelSelector="G"
        result="moved"
      />
      <feTurbulence
        ref={(el) => {
          turbRefs.current[i * 2 + 1] = el;
        }}
        type="fractalNoise"
        baseFrequency="1.6"
        numOctaves="1"
        seed={i * 2 + 2}
        result="speck"
      />
      <feColorMatrix
        in="speck"
        type="matrix"
        values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -5 0 0 0 3.6"
        result="holes"
      />
      <feComposite in="moved" in2="holes" operator="in" />
    </filter>
  );

  if (off) return null;

  return (
    <div
      ref={hostRef}
      aria-hidden
      className={cn(
        'mg-riso-in absolute inset-x-0 h-[calc(40svh-4rem)] min-h-[216px] overflow-hidden tablet:inset-0 tablet:h-auto',
        // On phones it clears the hero's own header; with the tabs, the bar is above the hero.
        underTabs ? 'top-0' : 'top-16'
      )}
    >
      <svg
        ref={svgRef}
        viewBox={WIDE_VIEW}
        preserveAspectRatio="xMaxYMax slice"
        className="absolute inset-0 h-full w-full"
      >
        <defs>
          {halftone('bright-lo', RISO_BRIGHT, 2.4, 75)}
          {halftone('bright-hi', RISO_BRIGHT, 3.9, 75)}
          {halftone('dark-lo', RISO_DARK, 2.3, 15)}
          {halftone('dark-mid', RISO_DARK, 3.4, 15)}
          {rough('bright', 0, 6)}
          {rough('dark', 1, 5)}
        </defs>

        <g ref={brightRef} style={{ mixBlendMode: 'multiply' }}>
          <g filter={`url(#${p('bright')})`}>
            <g ref={sunRef}>
              <circle cx="1230" cy="320" r="215" fill={RISO_BRIGHT} />
              <circle
                cx="1230"
                cy="320"
                r="275"
                fill="none"
                stroke={RISO_BRIGHT}
                strokeWidth="3"
                strokeDasharray="2 14"
              />
            </g>
            {/* A dune behind the wall, rising from the words' side. */}
            <path
              d="M600 840 C 680 700, 760 660, 900 660 L1600 660 L1600 840 Z"
              fill={`url(#${p('bright-lo')})`}
            />
            {stones.map((s, i) =>
              s.fill.startsWith('bright') ? (
                <path key={i} d={s.d} fill={`url(#${p(s.fill)})`} />
              ) : null
            )}
            <path
              d="M840 160 l18 -30 l18 30 M875 136 l14 -22 l14 22"
              fill="none"
              stroke={RISO_BRIGHT}
              strokeWidth="5"
            />
          </g>
        </g>

        <g ref={darkRef} style={{ mixBlendMode: 'multiply' }}>
          <g filter={`url(#${p('dark')})`}>
            {/* Giza: the lit face in a light screen, the shaded one solid. */}
            <path d="M1040 200 L680 800 L1140 800 Z" fill={`url(#${p('dark-lo')})`} />
            <path d="M1040 200 L1140 800 L1520 800 Z" fill={RISO_DARK} />
            <path
              d="M1040 200 L680 800 L1520 800 Z"
              fill="none"
              stroke={RISO_DARK}
              strokeWidth="5"
              strokeLinejoin="round"
            />
            {[300, 400, 500, 600, 700].map((y) => {
              const k = (y - 200) / 600;
              return (
                <line
                  key={y}
                  x1={1040 - 360 * k}
                  y1={y}
                  x2={1040 + 100 * k}
                  y2={y}
                  stroke={RISO_DARK}
                  strokeWidth="2.5"
                />
              );
            })}
            <rect x="0" y={WALL_TOP} width="1600" height={1000 - WALL_TOP} fill={PAPER} />
            {stones.map((s, i) => (
              <path
                key={i}
                d={s.d}
                fill={s.fill === 'dark-lo' ? `url(#${p('dark-mid')})` : 'none'}
                stroke={RISO_DARK}
                strokeWidth="6"
                strokeLinejoin="round"
              />
            ))}
          </g>
        </g>

        {/* Registration marks, printed in both inks. */}
        {[
          [600, 130],
          [1560, 130],
        ].map(([x, y]) => (
          <g key={x} fill="none" strokeWidth="1.5">
            <g stroke={RISO_DARK}>
              <circle cx={x} cy={y} r="11" />
              <path d={`M${x - 18} ${y}H${x + 18}M${x} ${y - 18}V${y + 18}`} />
            </g>
            <circle cx={x + 1.5} cy={y + 1} r="6" stroke={RISO_BRIGHT} />
          </g>
        ))}
      </svg>
      <div
        className="pointer-events-none absolute inset-0 mix-blend-multiply"
        style={{ backgroundImage: GRAIN }}
      />
    </div>
  );
}
