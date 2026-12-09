import { Landscape, type LandscapePhase, type LandscapeScene } from './LandscapeArt';

// Coordinates follow the 1024px paintings. Each city has its own circuit of
// three blue arrivals, a missing architectural element, and a place its light falls.
const earthport: LandscapeScene = {
  image: '/future-earthport.webp',
  districts: [
    {
      pool: [450, 710, 339, 176],
      trace: 'M217 660Q293 674 372 686 M496 695Q663 699 725 752 M727 838Q753 819 823 810',
    },
    { pool: [825, 614, 217, 171], trace: 'M705 700L792 716 M808 611L914 621 M862 568L951 570' },
    {
      pool: [512, 419, 173, 261],
      trace: 'M402 644Q433 480 455 224 M562 222Q564 472 588 641 M515 481V338',
    },
  ],
  opening: 'M439 490Q510 486 586 491L588 535Q511 541 439 534Z',
  joinery:
    'M452 490V534 M467 490V536 M482 489V536 M497 489V537 M512 489V538 M527 489V537 M542 489V537 M557 490V536 M572 490V535 M440 517Q514 522 587 518',
  reflection:
    'M445 545Q511 552 584 545 M458 552L454 592 M573 551L578 583 M478 705Q505 703 531 705 M490 711H524',
  halo: [514, 511, 164, 71],
};

const rimlight: LandscapeScene = {
  image: '/future-rimlight.webp',
  anchorTop: true,
  districts: [
    {
      pool: [529, 710, 279, 186],
      trace: 'M344 753Q465 816 591 797 M450 783L435 849 M685 687Q665 741 597 758',
    },
    {
      pool: [420, 487, 337, 194],
      trace:
        'M141 483Q232 378 409 382 M258 514Q387 427 499 443 M424 461L445 516 M719 390Q793 403 843 431',
    },
    {
      pool: [548, 292, 192, 199],
      trace: 'M511 345L534 251 M548 349L576 265 M520 159L585 137 M635 321L718 329',
    },
  ],
  opening: 'M527 162L582 143L597 215L547 231Z',
  joinery: 'M546 156L558 226 M565 149L578 220 M533 185L587 166 M540 207L592 190',
  reflection: 'M544 241L595 224 M539 256L526 315 M534 424H560 M519 496H557 M531 566H559',
  castLight: 'M548 229L593 215L558 363L546 384Z M546 364L558 364L590 697L495 697Z',
  halo: [563, 188, 118, 101],
};

const inward: LandscapeScene = {
  image: '/future-inward-sky.webp',
  anchorTop: true,
  districts: [
    {
      pool: [505, 667, 287, 155],
      trace: 'M364 695Q511 693 684 683 M451 608Q513 604 581 606 M559 723Q644 739 708 778',
    },
    {
      pool: [786, 428, 199, 222],
      trace: 'M678 617L723 624 M755 530L808 533 M804 442L836 425 M840 348L881 323',
    },
    {
      pool: [526, 210, 324, 121],
      trace: 'M205 257Q347 242 471 242 M625 234Q725 228 824 216 M480 123V163 M569 120L565 174',
    },
  ],
  opening: 'M467 244L625 238L626 255L467 263Z',
  joinery:
    'M484 243V262 M504 242V261 M524 242V260 M544 241V259 M564 240V258 M584 240V257 M605 239V256',
  reflection:
    'M449 272Q546 269 653 259 M523 554Q544 553 569 555 M529 563L558 565 M501 669Q533 670 548 668',
  castLight: 'M472 264L621 257L665 441Q536 463 414 448Z',
  halo: [547, 250, 184, 70],
};

export const Earthport = (p: LandscapePhase) => <Landscape scene={earthport} {...p} />;
export const Rimlight = (p: LandscapePhase) => <Landscape scene={rimlight} {...p} />;
export const InwardSky = (p: LandscapePhase) => <Landscape scene={inward} {...p} />;
