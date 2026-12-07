import { Beat, countTo, typeInto } from './storyPlayer';
import { STORY_PROPOSALS, STORY_RFP } from './welcomeData';
import { formatDollars } from './WelcomeScreen';
import styles from './welcome.module.css';

/**
 * The replay's timeline in three beats, written against the elements `WelcomeScreen` marks
 * with `data-el`. Flags (see `welcome.module.css`):
 *   Ask      cur focus typing press sent feed card drafted
 *   Propose  focusRfp p1 rv1 rt1 p2 rv2 rt2
 *   Fund     fundbtn fund1 org1 press1 ppl1 done1 fund2 org2 press2 ppl2 done2 glow
 * Money first shows in Fund.
 */
export function buildWelcomeBeats(root: HTMLElement): { beats: Beat[]; reset: () => void } {
  const el = (name: string) => root.querySelector<HTMLElement>(`[data-el="${name}"]`);
  const scr = el('scr') as HTMLElement;
  const cursor = el('cursor') as HTMLElement;
  /** How far the screen is scrolled up to keep the newest part in view. */
  let shift = 0;

  const withoutTransition = (node: HTMLElement, instant: boolean, apply: () => void) => {
    if (instant) node.style.transition = 'none';
    apply();
    if (instant) {
      void node.offsetWidth;
      node.style.transition = '';
    }
  };

  /** Glides the cursor to a point on `target`, relative to the screen it sits in. */
  const cursorTo = (target: HTMLElement | null, instant: boolean, dx = 0, dy = 0) => {
    if (!target) return;
    const s = scr.getBoundingClientRect();
    const t = target.getBoundingClientRect();
    const x = t.left - s.left + t.width * 0.5 + dx;
    const y = t.top - s.top + t.height * 0.55 + dy;
    withoutTransition(cursor, instant, () => {
      cursor.style.transform = `translate(${x}px, ${y}px)`;
    });
  };
  const rest = (instant: boolean) => {
    const s = scr.getBoundingClientRect();
    cursorTo(scr, instant, s.width * 0.3, s.height * 0.25);
  };
  const click = (instant: boolean) => {
    if (instant) return;
    cursor.classList.remove(styles.click);
    void cursor.offsetWidth;
    cursor.classList.add(styles.click);
  };
  /** A brief blue wash on a row that has just arrived. */
  const lit = (name: string, instant: boolean) => {
    const row = el(name);
    if (instant || !row) return;
    row.classList.add(styles.lit);
    requestAnimationFrame(() => requestAnimationFrame(() => row.classList.remove(styles.lit)));
  };
  /** Scrolls the screen up just enough that `name` sits fully inside it. */
  const reveal = (name: string, instant: boolean) => {
    const target = el(name);
    const frame = scr.parentElement;
    if (!target || !frame) return;
    const bottom =
      target.getBoundingClientRect().bottom - frame.getBoundingClientRect().top + shift;
    shift = Math.max(0, Math.ceil(bottom - (frame.clientHeight - 14)));
    withoutTransition(scr, instant, () => {
      scr.style.transform = shift ? `translateY(${-shift}px)` : '';
    });
  };
  /** Counts proposal `i`'s amount up to the funder's share, or on to its full total. */
  const raise =
    (i: number, part: 'funder' | 'all', ms: number) => (instant: boolean, alive: () => boolean) => {
      const { funder, community } = STORY_PROPOSALS[i].funding;
      countTo(
        root.querySelector<HTMLElement>(`[data-amt="${i}"]`),
        part === 'funder' ? funder : funder + community,
        ms,
        instant,
        alive,
        formatDollars,
        part === 'funder' ? 0 : funder
      );
    };

  const reset = () => {
    cursor.classList.remove(styles.click);
    shift = 0;
    scr.style.transform = '';
    const typed = el('typed');
    const title = el('title');
    if (typed) typed.textContent = '';
    if (title) title.textContent = '';
    root.querySelectorAll('[data-amt]').forEach((n) => (n.textContent = '$0'));
  };

  const beats: Beat[] = [
    {
      // Ask: the question is typed, AI drafts it, the card lands in the feed.
      dur: 6600,
      steps: [
        [0, () => rest(true)],
        [0, 'cur'],
        [120, (i) => cursorTo(el('box'), i, -40, 0)],
        [1000, 'focus typing'],
        [1000, (i, alive) => typeInto(el('typed'), STORY_RFP.question, 1700, i, alive)],
        [2900, (i) => cursorTo(el('draft'), i)],
        [3800, click],
        [3800, 'press'],
        [4050, 'sent feed -cur'],
        [4350, 'card'],
        [5000, 'drafted'],
        [5000, (i, alive) => typeInto(el('title'), STORY_RFP.title, 650, i, alive)],
      ],
    },
    {
      // Propose: two real plans arrive, each with its peer reviews and average score.
      dur: 4800,
      steps: [
        [0, 'focusRfp'],
        [500, 'p1'],
        [500, (i) => lit('prow1', i)],
        [1000, 'rv1'],
        [1400, 'rt1'],
        [1900, 'p2'],
        [1900, (i) => lit('prow2', i)],
        [2400, 'rv2'],
        [2800, 'rt2'],
        [3600, (i) => reveal('prow2', i)],
      ],
    },
    {
      // Fund: the first money in the story. The funder's 75% fills each bar, then the
      // community adds the last 25% (the cursor presses Fund for them).
      dur: 9400,
      steps: [
        [0, 'fundbtn'],
        [0, (i) => i || rest(true)],
        [800, (i) => reveal('fline1', i)],
        [800, 'fund1'],
        [900, 'org1'],
        [900, raise(0, 'funder', 1200)],
        [2300, 'cur'],
        [2400, (i) => i || cursorTo(el('fund1'), false)],
        [3200, click],
        [3200, 'press1'],
        [3400, 'ppl1 -press1'],
        [3400, raise(0, 'all', 900)],
        [4400, 'done1'],
        [4600, (i) => reveal('fline2', i)],
        [4600, 'fund2'],
        [4700, 'org2'],
        [4700, raise(1, 'funder', 1200)],
        [5900, (i) => i || cursorTo(el('fund2'), false)],
        [6700, click],
        [6700, 'press2'],
        [6900, 'ppl2 -press2'],
        [6900, raise(1, 'all', 700)],
        [7800, 'done2 glow -cur'],
      ],
    },
  ];

  return { beats, reset };
}
