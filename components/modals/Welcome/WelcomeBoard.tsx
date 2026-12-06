'use client';

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { cn } from '@/utils/styles';
import { TravelToken, WelcomePlate } from './WelcomePlates';
import { createPlateMotion, PlateMotion } from './welcomeMotion';
import styles from './welcome.module.css';

export const WELCOME_STEPS = [
  { name: 'Ask', line: 'Post a question science should answer.' },
  { name: 'Propose', line: 'Scientists send plans to answer it.' },
  { name: 'Review', line: 'AI and expert reviewers check every plan.' },
  { name: 'Fund', line: 'Fund the best and follow the results.' },
];

/** How long each step plays before its token leaves for the next one. */
const LEAVE_AFTER_MS = [2500, 3500, 2800];
/** How long the last step holds before the board starts over. */
const HOLD_LAST_MS = 5600;
const TRAVEL_MS = 1150;
/** Board layout: steps run clockwise, so Fund sits under Ask. */
const BOARD_AREAS = ['1 / 1', '1 / 2', '2 / 2', '2 / 1'];

type Point = { x: number; y: number };
interface Link {
  /** The dotted connector and its arrowhead. */
  d: string;
  arrow?: string;
}
interface Geometry {
  links: Link[];
  /** The faint link from Fund back to Ask (board only). */
  loop?: Link;
  /** The path each token flies, with its size and where the lit line trails it. */
  travel: { d: string; scale: number; offset: number }[];
}

const pt = (x: number, y: number): Point => ({ x, y });
const line = (a: Point, b: Point) =>
  `M${a.x.toFixed(1)} ${a.y.toFixed(1)} L${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
function arrowHead(tip: Point, from: Point) {
  const a = Math.atan2(tip.y - from.y, tip.x - from.x);
  const size = 7.5;
  const p1 = pt(tip.x - size * Math.cos(a - 0.6), tip.y - size * Math.sin(a - 0.6));
  const p2 = pt(tip.x - size * Math.cos(a + 0.6), tip.y - size * Math.sin(a + 0.6));
  return `M${p1.x.toFixed(1)} ${p1.y.toFixed(1)} L${tip.x.toFixed(1)} ${tip.y.toFixed(1)} L${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
}

function measure(stage: HTMLElement, pics: HTMLElement[], layout: 'board' | 'rows'): Geometry {
  // Layout offsets, not client rects: the modal scales in, and a transform must not skew this.
  const rects = pics.map((el) => {
    let x = 0;
    let y = 0;
    for (let node: HTMLElement | null = el; node && node !== stage; ) {
      x += node.offsetLeft;
      y += node.offsetTop;
      node = node.offsetParent as HTMLElement | null;
    }
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    return { x, y, w, h, cx: x + w / 2, cy: y + h / 2 };
  });
  const scale = (rects[0].w / 200) * (layout === 'rows' ? 1.05 : 0.95);
  const links: Link[] = [];
  const travel: Geometry['travel'] = [];

  if (layout === 'rows') {
    const cx = rects[0].cx;
    for (let i = 0; i < 3; i++) {
      const a = rects[i];
      const b = rects[i + 1];
      links.push({ d: line(pt(cx, a.y + a.h + 4), pt(cx, b.y - 4)) });
      travel.push({
        d: line(pt(cx, a.cy + a.h * 0.22), pt(cx, b.cy - b.h * 0.22)),
        scale,
        offset: -(a.h * 0.28 + 4),
      });
    }
    return { links, travel };
  }

  type Side = 'r' | 'l' | 'b' | 't';
  // Vertical links run at 80% across, clear of the step names under the pictures.
  const edge = (r: (typeof rects)[number], side: Side, inset: number): Point =>
    ({
      r: pt(r.x + r.w - inset, r.cy),
      l: pt(r.x + inset, r.cy),
      b: pt(r.x + r.w * 0.8, r.y + r.h - inset),
      t: pt(r.x + r.w * 0.8, r.y + inset),
    })[side];
  const opposite: Record<Side, Side> = { r: 'l', l: 'r', b: 't', t: 'b' };
  const directions: Side[] = ['r', 'b', 'l'];
  const inset = 0.17 * rects[0].w;
  directions.forEach((side, i) => {
    const from = edge(rects[i], side, -6);
    const to = edge(rects[i + 1], opposite[side], -8);
    links.push({ d: line(from, to), arrow: arrowHead(to, from) });
    travel.push({
      d: line(edge(rects[i], side, inset), edge(rects[i + 1], opposite[side], inset)),
      scale,
      offset: -(inset + 6),
    });
  });
  const loopFrom = edge(rects[3], 't', -6);
  const loopTo = edge(rects[0], 'b', -8);
  return {
    links,
    travel,
    loop: { d: line(loopFrom, loopTo), arrow: arrowHead(loopTo, loopFrom) },
  };
}

const easeInOut = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

export interface WelcomeBoardHandle {
  /** Plays one step's picture again (hover or tap on a step). */
  replay(step: number): void;
}

interface WelcomeBoardProps {
  /** `board`: a 2 x 2 loop of pictures. `rows`: one row per step with its line beside it. */
  layout: 'board' | 'rows';
  /** True when the viewer asked for reduced motion: every picture shows its finished state. */
  reducedMotion: boolean;
  /** The step that is playing, or -1 between rounds. */
  active: number;
  onActiveChange: (step: number) => void;
}

/**
 * The four pictures of the welcome card and the relay between them: each step plays in
 * turn, then a token (the question, the plan, the approved plan) travels to the next.
 * Only the playing step and its token move.
 */
export const WelcomeBoard = forwardRef<WelcomeBoardHandle, WelcomeBoardProps>(function WelcomeBoard(
  { layout, reducedMotion, active, onActiveChange },
  ref
) {
  const stageRef = useRef<HTMLDivElement>(null);
  const picRefs = useRef<(HTMLDivElement | null)[]>([]);
  const litRefs = useRef<(SVGPathElement | null)[]>([]);
  const litArrowRefs = useRef<(SVGPathElement | null)[]>([]);
  const travelRefs = useRef<(SVGPathElement | null)[]>([]);
  const tokenRefs = useRef<(SVGGElement | null)[]>([]);
  const linksRef = useRef<SVGSVGElement>(null);
  const motions = useRef<PlateMotion[]>([]);
  const lit = useRef([0, 0, 0]);
  const lastPlayed = useRef([0, 0, 0, 0]);
  const [geometry, setGeometry] = useState<Geometry | null>(null);

  const plates = useCallback(
    () =>
      picRefs.current.map((pic) => pic?.querySelector<SVGSVGElement>('svg[data-plate]') ?? null),
    []
  );

  const setLit = useCallback((i: number, value: number) => {
    lit.current[i] = value;
    const path = litRefs.current[i];
    if (!path) return;
    const length = path.getTotalLength();
    path.style.strokeDasharray = `${length} ${length}`;
    path.style.strokeDashoffset = (length * (1 - Math.max(0, Math.min(1, value)))).toFixed(1);
    const arrow = litArrowRefs.current[i];
    if (arrow) arrow.dataset.on = value >= 1 ? '1' : '0';
  }, []);

  const play = useCallback(
    (i: number) => {
      const svg = plates()[i];
      if (!svg) return;
      // Restart the CSS animations: drop the class, force a style pass, add it back.
      svg.classList.remove(styles.act, styles.fin);
      svg.getBoundingClientRect();
      svg.classList.add(styles.act);
      motions.current[i]?.play();
      lastPlayed.current[i] = performance.now();
    },
    [plates]
  );

  const replay = useCallback(
    (step: number) => {
      if (reducedMotion) return;
      // Ignore a second hover or tap while the step has only just started.
      if (performance.now() - lastPlayed.current[step] < 900) return;
      play(step);
    },
    [play, reducedMotion]
  );
  useImperativeHandle(ref, () => ({ replay }), [replay]);

  // Connector geometry follows the pictures' real positions.
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const update = () => {
      const pics = picRefs.current.filter((el): el is HTMLDivElement => !!el);
      if (pics.length === 4 && pics[0].offsetWidth) setGeometry(measure(stage, pics, layout));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [layout]);

  // Lit lengths depend on the paths just drawn.
  useLayoutEffect(() => {
    [0, 1, 2].forEach((i) => setLit(i, lit.current[i]));
  }, [geometry, setLit]);

  // The relay.
  useEffect(() => {
    const svgs = plates();
    if (svgs.some((svg) => !svg)) return;
    motions.current = svgs.map((svg, i) => createPlateMotion(svg as SVGSVGElement, i));
    lit.current = [0, 0, 0];
    [0, 1, 2].forEach((i) => setLit(i, 0));

    if (reducedMotion) {
      svgs.forEach((svg, i) => {
        svg?.classList.add(styles.act);
        motions.current[i].still();
      });
      onActiveChange(-1);
      return () => {
        svgs.forEach((svg) => svg?.classList.remove(styles.act));
        motions.current.forEach((motion) => motion.stop());
      };
    }

    let cancelled = false;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    let frame = 0;
    const wait = (ms: number) =>
      new Promise<void>((resolve, reject) => {
        const id = setTimeout(() => {
          timers.delete(id);
          if (cancelled) reject(new Error('cancelled'));
          else resolve();
        }, ms);
        timers.add(id);
      });

    const travel = (i: number) =>
      new Promise<void>((resolve, reject) => {
        const path = travelRefs.current[i];
        const token = tokenRefs.current[i];
        const scale = Number(path?.dataset.scale ?? 1);
        const offset = Number(path?.dataset.offset ?? 0);
        if (!path || !token) return resolve();
        const length = path.getTotalLength();
        const litLength = litRefs.current[i]?.getTotalLength() || 1;
        token.style.display = 'block';
        const start = performance.now();
        const step = (now: number) => {
          if (cancelled) {
            token.style.display = 'none';
            return reject(new Error('cancelled'));
          }
          const u = Math.min(1, (now - start) / TRAVEL_MS);
          const e = easeInOut(u);
          const p = path.getPointAtLength(e * length);
          // The plane points along its flight.
          let angle = 0;
          if (i === 1) {
            const ahead = path.getPointAtLength(Math.min(length, e * length + 2));
            const behind = path.getPointAtLength(Math.max(0, e * length - 2));
            angle = (Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180) / Math.PI - 14;
          }
          token.setAttribute(
            'transform',
            `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) scale(${scale.toFixed(3)}) rotate(${angle.toFixed(1)})`
          );
          token.style.opacity = String(u < 0.14 ? u / 0.14 : u > 0.86 ? (1 - u) / 0.14 : 1);
          setLit(i, (e * length + offset) / litLength);
          if (u < 1) {
            frame = requestAnimationFrame(step);
          } else {
            token.style.display = 'none';
            setLit(i, 1);
            resolve();
          }
        };
        frame = requestAnimationFrame(step);
      });

    // A calm restart: the pictures dissolve, go back to their first frame, and return.
    const startOver = () => {
      svgs.forEach((svg) =>
        svg?.animate(
          [
            { opacity: 1 },
            { opacity: 0, offset: 0.45 },
            { opacity: 0, offset: 0.55 },
            { opacity: 1 },
          ],
          { duration: 1100, easing: 'ease-in-out' }
        )
      );
      linksRef.current?.classList.add(styles.fading);
      const id = setTimeout(() => {
        timers.delete(id);
        svgs.forEach((svg) => svg?.classList.remove(styles.act, styles.fin));
        motions.current.forEach((motion) => motion.reset());
        [0, 1, 2].forEach((i) => setLit(i, 0));
        linksRef.current?.classList.remove(styles.fading);
      }, 560);
      timers.add(id);
    };

    const run = async () => {
      await wait(380);
      for (let i = 0; ; ) {
        onActiveChange(i);
        play(i);
        if (i < 3) {
          await wait(LEAVE_AFTER_MS[i]);
          await travel(i);
          i++;
        } else {
          await wait(HOLD_LAST_MS);
          onActiveChange(-1);
          startOver();
          await wait(1300);
          i = 0;
        }
      }
    };
    run().catch(() => {});

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
      cancelAnimationFrame(frame);
      tokenRefs.current.forEach((token) => token && (token.style.display = 'none'));
      svgs.forEach((svg) => svg?.classList.remove(styles.act, styles.fin));
      motions.current.forEach((motion) => motion.stop());
      linksRef.current?.classList.remove(styles.fading);
    };
  }, [layout, reducedMotion, onActiveChange, plates, play, setLit]);

  return (
    <div
      ref={stageRef}
      className={cn(
        styles.board,
        reducedMotion && styles.still,
        'relative isolate',
        layout === 'board'
          ? 'grid grid-cols-2 gap-10 px-[18px] pb-1.5 pt-3.5'
          : 'flex flex-1 flex-col justify-center gap-[18px]'
      )}
    >
      <svg ref={linksRef} className={styles.links} aria-hidden="true">
        {geometry?.links.map((link, i) => (
          <g key={i}>
            <path className={styles.dots} d={link.d} />
            {link.arrow && <path className={styles.arrow} d={link.arrow} />}
          </g>
        ))}
        {geometry?.loop && (
          <g>
            <path className={cn(styles.dots, styles.loop)} d={geometry.loop.d} />
            <path className={cn(styles.arrow, styles.loop)} d={geometry.loop.arrow} />
          </g>
        )}
        <g className={styles.litGroup}>
          {geometry?.links.map((link, i) => (
            <g key={i}>
              <path
                ref={(el) => {
                  litRefs.current[i] = el;
                }}
                className={styles.lit}
                d={link.d}
              />
              {link.arrow && (
                <path
                  ref={(el) => {
                    litArrowRefs.current[i] = el;
                  }}
                  className={styles.litArrow}
                  d={link.arrow}
                />
              )}
            </g>
          ))}
        </g>
      </svg>
      <svg className={styles.fly} aria-hidden="true">
        {geometry?.travel.map((t, i) => (
          <path
            key={i}
            ref={(el) => {
              travelRefs.current[i] = el;
            }}
            d={t.d}
            data-scale={t.scale}
            data-offset={t.offset}
            fill="none"
            stroke="none"
          />
        ))}
        {[0, 1, 2].map((i) => (
          <g
            key={i}
            ref={(el) => {
              tokenRefs.current[i] = el;
            }}
            className={styles.token}
          >
            <TravelToken step={i} />
          </g>
        ))}
      </svg>

      {WELCOME_STEPS.map((step, i) => (
        <div
          key={step.name}
          className={cn(
            'relative',
            active === i && styles.on,
            layout === 'rows' &&
              'grid grid-cols-[clamp(92px,15.5dvh,132px)_minmax(0,1fr)] items-center gap-[18px]'
          )}
          style={layout === 'board' ? { gridArea: BOARD_AREAS[i] } : undefined}
          onMouseEnter={() => replay(i)}
          onClick={() => replay(i)}
        >
          <div
            ref={(el) => {
              picRefs.current[i] = el;
            }}
            className={styles.pic}
          >
            <WelcomePlate step={i} />
          </div>
          <div className={layout === 'board' ? 'px-0.5 pt-2.5' : undefined}>
            <div
              className={cn(
                'flex items-baseline gap-1.5 font-semibold leading-none tracking-[-0.01em] transition-colors duration-500',
                layout === 'board' ? 'text-base' : 'text-[17px]',
                active === i ? 'text-primary-500' : 'text-navy'
              )}
            >
              <span className="font-bold text-primary-500">{i + 1}</span>
              {step.name}
            </div>
            {layout === 'rows' && (
              <p className="mt-1.5 text-[15px] leading-[1.45] text-gray-600">{step.line}</p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
});
