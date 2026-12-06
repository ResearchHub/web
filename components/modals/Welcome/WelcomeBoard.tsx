'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/utils/styles';
import { TravelToken, WelcomePlate } from './WelcomePlates';
import { createPlateMotion, PlateMotion } from './welcomeMotion';
import styles from './welcome.module.css';

const STEPS = [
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

type Point = { x: number; y: number };
interface Geometry {
  /** The dotted connector from each picture to the next, and its arrowhead. */
  links: { d: string; arrow: string }[];
  /** The path each token flies, with its size and where the lit line trails it. */
  travel: { d: string; scale: number; offset: number }[];
}

const pt = (x: number, y: number): Point => ({ x, y });
/**
 * An S-shaped path from `a` down to `b`: it leaves and arrives vertically and crosses
 * sideways in between, so it runs through the gap between two rows.
 */
const sCurve = (a: Point, b: Point) => {
  const reach = b.y - a.y;
  return `M${a.x.toFixed(1)} ${a.y.toFixed(1)} C${a.x.toFixed(1)} ${(a.y + reach).toFixed(1)} ${b.x.toFixed(1)} ${(b.y - reach).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
};
/** An arrowhead pointing straight down at `tip`. */
const arrowDown = (tip: Point) =>
  `M${(tip.x - 4.2).toFixed(1)} ${(tip.y - 6.2).toFixed(1)} L${tip.x.toFixed(1)} ${tip.y.toFixed(1)} L${(tip.x + 4.2).toFixed(1)} ${(tip.y - 6.2).toFixed(1)}`;

function measure(stage: HTMLElement, pics: HTMLElement[]): Geometry {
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
  const scale = rects[0].w / 200;
  const geometry: Geometry = { links: [], travel: [] };
  for (let i = 0; i < 3; i++) {
    const a = rects[i];
    const b = rects[i + 1];
    const to = pt(b.cx, b.y - 6);
    geometry.links.push({ d: sCurve(pt(a.cx, a.y + a.h + 5), to), arrow: arrowDown(to) });
    geometry.travel.push({
      d: sCurve(pt(a.cx, a.cy + a.h * 0.22), pt(b.cx, b.cy - b.h * 0.22)),
      scale,
      offset: -(a.h * 0.28 + 5),
    });
  }
  return geometry;
}

const easeInOut = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

interface WelcomeBoardProps {
  /** True when the viewer asked for reduced motion: every picture shows its finished state. */
  reducedMotion: boolean;
}

/**
 * The four steps of the welcome card, each a picture with its text beside it, on
 * alternating sides. The steps play in turn: when one finishes, a token (the question,
 * the plan, the approved plan) travels the winding path to the next. Only the playing
 * step and its token move. Hovering or tapping a step plays it again.
 */
export function WelcomeBoard({ reducedMotion }: WelcomeBoardProps) {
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
  /** The step that is playing, or -1 between rounds. */
  const [active, setActive] = useState(-1);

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

  const replay = (step: number) => {
    if (reducedMotion) return;
    // Ignore a second hover or tap while the step has only just started.
    if (performance.now() - lastPlayed.current[step] < 900) return;
    play(step);
  };

  // Connector geometry follows the pictures' real positions.
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const update = () => {
      const pics = picRefs.current.filter((el): el is HTMLDivElement => !!el);
      if (pics.length === 4 && pics[0].offsetWidth) setGeometry(measure(stage, pics));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  // Lit lengths depend on the paths just drawn.
  useLayoutEffect(() => {
    [0, 1, 2].forEach((i) => setLit(i, lit.current[i]));
  }, [geometry, setLit]);

  // The relay.
  useEffect(() => {
    const svgs = plates();
    if (svgs.some((svg) => !svg)) return;
    const plateMotions = svgs.map((svg, i) => createPlateMotion(svg as SVGSVGElement, i));
    motions.current = plateMotions;
    lit.current = [0, 0, 0];
    [0, 1, 2].forEach((i) => setLit(i, 0));

    if (reducedMotion) {
      svgs.forEach((svg, i) => {
        svg?.classList.add(styles.act);
        plateMotions[i].still();
      });
      setActive(-1);
      return () => {
        svgs.forEach((svg) => svg?.classList.remove(styles.act));
        plateMotions.forEach((motion) => motion.stop());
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
        if (!path || !token) return resolve();
        const scale = Number(path.dataset.scale ?? 1);
        const offset = Number(path.dataset.offset ?? 0);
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
        plateMotions.forEach((motion) => motion.reset());
        [0, 1, 2].forEach((i) => setLit(i, 0));
        linksRef.current?.classList.remove(styles.fading);
      }, 560);
      timers.add(id);
    };

    const run = async () => {
      await wait(380);
      for (let i = 0; ; ) {
        setActive(i);
        play(i);
        if (i < 3) {
          await wait(LEAVE_AFTER_MS[i]);
          await travel(i);
          i++;
        } else {
          await wait(HOLD_LAST_MS);
          setActive(-1);
          startOver();
          await wait(1300);
          i = 0;
        }
      }
    };
    run().catch(() => {});

    const tokens = tokenRefs.current;
    const links = linksRef.current;
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
      cancelAnimationFrame(frame);
      tokens.forEach((token) => token && (token.style.display = 'none'));
      svgs.forEach((svg) => svg?.classList.remove(styles.act, styles.fin));
      plateMotions.forEach((motion) => motion.stop());
      links?.classList.remove(styles.fading);
    };
  }, [reducedMotion, plates, play, setLit]);

  return (
    <div
      ref={stageRef}
      className={cn(
        styles.board,
        reducedMotion && styles.still,
        // The picture size follows the screen's height, so all four steps fit without scrolling.
        'relative isolate flex flex-1 flex-col justify-center gap-[clamp(18px,3.2dvh,30px)] [--welcome-pic:clamp(84px,14.5dvh,168px)]'
      )}
    >
      <svg ref={linksRef} className={styles.links} aria-hidden="true">
        {geometry?.links.map((link, i) => (
          <g key={i}>
            <path className={styles.dots} d={link.d} />
            <path className={styles.arrow} d={link.arrow} />
          </g>
        ))}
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
              <path
                ref={(el) => {
                  litArrowRefs.current[i] = el;
                }}
                className={styles.litArrow}
                d={link.arrow}
              />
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

      <ol className="contents">
        {STEPS.map((step, i) => {
          // Odd rows are flipped: text first, picture on the right.
          const flip = i % 2 === 1;
          return (
            <li
              key={step.name}
              className={cn(
                'relative grid items-center gap-[clamp(16px,4vw,28px)]',
                flip
                  ? 'grid-cols-[minmax(0,1fr)_var(--welcome-pic)]'
                  : 'grid-cols-[var(--welcome-pic)_minmax(0,1fr)]',
                active === i && styles.on
              )}
              onMouseEnter={() => replay(i)}
              onClick={() => replay(i)}
            >
              <div
                ref={(el) => {
                  picRefs.current[i] = el;
                }}
                className={cn(styles.pic, flip && 'order-2')}
              >
                <WelcomePlate step={i} />
              </div>
              <div className={cn(flip && 'order-1')}>
                <h3
                  className={cn(
                    'flex items-baseline gap-2 text-[19px] font-semibold leading-none tracking-[-0.015em] transition-colors duration-500',
                    active === i ? 'text-primary-500' : 'text-navy'
                  )}
                >
                  <span className="font-bold text-primary-500">{i + 1}</span>
                  {step.name}
                </h3>
                <p className="mt-2 text-[15.5px] leading-[1.45] text-gray-600">{step.line}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
