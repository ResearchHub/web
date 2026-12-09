import { useId } from 'react';
import css from './LandscapeArt.module.css';

export type LandscapePhase = { step: number; complete: boolean };
type Pool = readonly [x: number, y: number, rx: number, ry: number];
export type LandscapeScene = {
  image: string;
  // Keep high skyline landmarks in frame when the painted area gets wide and shallow.
  anchorTop?: boolean;
  // Each example illuminates one district and traces a feature in the painting.
  districts: readonly { pool: Pool; trace: string }[];
  // The missing piece, its reflection, and its halo are in painting coordinates.
  opening: string;
  reflection: string;
  castLight?: string;
  joinery: string;
  halo: Pool;
};

const harbor: LandscapeScene = {
  image: '/future-cloud-harbor.webp',
  districts: [
    { pool: [187, 435, 235, 190], trace: 'M86 437Q167 440 250 435 M101 412Q158 455 241 407' },
    { pool: [470, 346, 330, 200], trace: 'M260 364Q262 431 545 469 M447 377Q447 290 810 302' },
    {
      pool: [646, 484, 259, 245],
      trace: 'M383 519Q461 527 516 495Q561 465 622 476 M539 412Q611 390 663 390',
    },
  ],
  opening: 'M637 471Q672 476 697 486L675 494Q652 486 635 482Z',
  reflection: 'M669 491Q661 540 651 603T632 746 M677 492Q665 555 661 574 M665 515Q648 595 646 635',
  joinery: 'M646 475L644 483 M660 477L656 487 M674 480L668 490 M687 483L680 490',
  halo: [667, 486, 104, 49],
};

const garden: LandscapeScene = {
  image: '/future-pelagic-garden.webp',
  districts: [
    { pool: [299, 565, 248, 192], trace: 'M191 599Q173 459 284 414 M254 598Q292 516 402 492' },
    {
      pool: [536, 490, 199, 186],
      trace: 'M519 627Q557 512 509 457 M598 559Q629 459 565 397 M465 462Q543 424 530 370',
    },
    {
      pool: [451, 264, 221, 175],
      trace: 'M319 307Q380 278 443 314 M375 212Q432 198 469 247 M524 167Q532 189 524 213',
    },
  ],
  opening: 'M485 344C511 342 515 379 489 384C465 386 458 350 485 344Z',
  reflection: 'M480 387Q471 413 449 432 M500 380Q517 403 506 421 M462 365Q443 360 431 348',
  joinery: 'M471 353Q492 363 489 383 M483 345Q502 359 501 373',
  halo: [486, 363, 103, 87],
};

const lift: LandscapeScene = {
  image: '/future-orbital-lift.webp',
  districts: [
    { pool: [451, 699, 221, 312], trace: 'M407 939L487 539 M430 846L504 538' },
    {
      pool: [379, 343, 213, 182],
      trace: 'M268 319C259 412 408 498 521 515 M373 332C376 296 449 284 521 298',
    },
    {
      pool: [638, 331, 232, 247],
      trace: 'M554 208L534 315 M565 349Q678 397 669 416 M574 537Q710 550 761 510',
    },
  ],
  opening:
    'M530 431Q620 445 685 426Q704 428 719 444Q724 454 698 460Q627 477 540 457Q519 452 530 431Z',
  reflection: 'M524 469Q635 494 738 461 M539 474Q625 492 693 478',
  joinery:
    'M557 435L550 458 M580 438L574 464 M605 439L602 465 M632 439L631 466 M659 436L661 465 M686 430L691 460',
  halo: [625, 448, 165, 61],
};

export function Landscape({ scene, step, complete }: LandscapePhase & { scene: LandscapeScene }) {
  const id = useId();
  const ref = (name: string) => `url(#${id}-${name})`;
  const [x, y, rx, ry] = scene.halo;
  const visible = (i: number) => complete || step > i;

  return (
    <svg
      data-landscape=""
      viewBox="0 75 1024 850"
      preserveAspectRatio={scene.anchorTop ? 'xMidYMin slice' : 'xMidYMid slice'}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id={`${id}-pool`}>
          <stop offset=".46" stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask
          id={`${id}-exposure`}
          maskUnits="userSpaceOnUse"
          x="0"
          y="0"
          width="1024"
          height="1024"
        >
          <rect width="1024" height="1024" fill="#939393" />
          {scene.districts.map(({ pool: [cx, cy, w, h] }, i) => (
            <ellipse
              key={cx}
              cx={cx}
              cy={cy}
              rx={w}
              ry={h}
              fill={ref('pool')}
              className={css.arrival}
              data-lit={visible(i)}
            />
          ))}
        </mask>
        {complete && (
          <>
            <radialGradient id={`${id}-glow`}>
              <stop stopColor="#fff5c3" stopOpacity=".93" />
              <stop offset=".39" stopColor="#ffd078" stopOpacity=".48" />
              <stop offset="1" stopColor="#ffba58" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`${id}-glass`} x2=".28" y2="1">
              <stop stopColor="#fffadd" />
              <stop offset=".48" stopColor="#ffdf91" />
              <stop offset="1" stopColor="#e9a94f" />
            </linearGradient>
            <linearGradient id={`${id}-spill`} x2="0" y2="1">
              <stop stopColor="#ffedb4" />
              <stop offset=".55" stopColor="#ffd183" stopOpacity=".62" />
              <stop offset="1" stopColor="#ffc569" stopOpacity="0" />
            </linearGradient>
          </>
        )}
      </defs>
      <image href={scene.image} width="1024" height="1024" mask={ref('exposure')} />
      {scene.districts.map(({ trace }, i) => (
        <g
          key={trace}
          className={css.arrival}
          data-lit={visible(i)}
          fill="none"
          strokeLinecap="round"
        >
          <path d={trace} stroke="#319cff" strokeWidth="7" opacity=".34" />
          <path d={trace} stroke="#baf4ff" strokeWidth="2.4" />
        </g>
      ))}
      <g className={css.arrival} data-lit={visible(2)}>
        {complete ? (
          <g className={css.reveal}>
            <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={ref('glow')} />
            {scene.castLight && <path d={scene.castLight} fill={ref('spill')} opacity=".23" />}
            <path
              d={scene.reflection}
              fill="none"
              stroke={ref('spill')}
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path d={scene.opening} fill={ref('glass')} stroke="#fff1ba" strokeWidth="3" />
            <path d={scene.joinery} fill="none" stroke="#996031" strokeWidth="1.7" opacity=".72" />
          </g>
        ) : (
          <g>
            <path
              d={scene.opening}
              fill="#192d49"
              fillOpacity=".87"
              stroke="#b9f4ff"
              strokeWidth="2.7"
            />
            <path d={scene.opening} fill="none" stroke="#6bdeff" strokeWidth="8" opacity=".24" />
          </g>
        )}
      </g>
    </svg>
  );
}

export const CloudHarbor = (props: LandscapePhase) => <Landscape scene={harbor} {...props} />;
export const PelagicGarden = (props: LandscapePhase) => <Landscape scene={garden} {...props} />;
export const OrbitalLift = (props: LandscapePhase) => <Landscape scene={lift} {...props} />;
