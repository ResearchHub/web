import { Beat, countTo, typeInto } from './storyPlayer';
import { STORY_PROPOSALS, STORY_RFP } from './welcomeData';
import { formatDollars } from './WelcomeScreen';
import styles from './welcome.module.css';

/**
 * The replay's timeline in three beats, written against the elements `WelcomeScreen` marks
 * with `data-el`. Flags (see `welcome.module.css`):
 *   Ask      cur focus typing press sent feed card drafted
 *   Propose  focusRfp p1 rv1 rt1 p2 rv2 rt2 p3
 *   Fund     fundbtn press1 fund1 fill1 done1 press2 fund2 fill2 done2 glow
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
  const raise = (i: number) => (instant: boolean, alive: () => boolean) =>
    countTo(
      root.querySelector<HTMLElement>(`[data-amt="${i}"]`),
      STORY_PROPOSALS[i].raised,
      1500,
      instant,
      alive,
      formatDollars
    );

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
      dur: 7200,
      steps: [
        [0, 'focusRfp'],
        [900, 'p1'],
        [900, (i) => lit('prow1', i)],
        [1700, 'rv1'],
        [2500, 'rt1'],
        [3200, 'p2'],
        [3200, (i) => lit('prow2', i)],
        [4000, 'rv2'],
        [4800, 'rt2'],
        [5400, 'p3'],
        [6300, (i) => reveal('slot', i)],
      ],
    },
    {
      // Fund: the first money in the story fills both plans.
      dur: 8200,
      steps: [
        [0, 'fundbtn'],
        [0, (i) => i || rest(true)],
        [900, (i) => reveal('fline1', i)],
        [900, 'cur'],
        [1000, (i) => i || cursorTo(el('fund1'), false)],
        [1900, click],
        [1900, 'press1'],
        [2100, 'fund1 -press1'],
        [2400, 'fill1'],
        [2400, raise(0)],
        [3900, 'done1'],
        [4000, (i) => reveal('fline2', i)],
        [4100, (i) => i || cursorTo(el('fund2'), false)],
        [5000, click],
        [5000, 'press2'],
        [5200, 'fund2 -press2'],
        [5500, 'fill2'],
        [5500, raise(1)],
        [7000, 'done2 glow -cur'],
      ],
    },
  ];

  return { beats, reset };
}
