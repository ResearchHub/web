# Offering several heroes

The hero is what the reviewer reacts to first and most, and a description of
an idea does not get a reaction: a built figure does. On four pages in a row
the hero was settled by putting several built figures side by side and
letting him pick. This file says when to do that and how.

## When

- **Not on the first pass.** Build one hero, the best idea you have, and
  name two others in your report (step 5).
- **When it comes back.** "Can we iterate on the hero", "let's try other
  graphics", "a few variations I can pick from", or a note that suggests a
  direction ("maybe some entities binding…", "a design where the human is
  the hourglass"). Build the suggestion as one option and two or three more
  of your own beside it. Do not replace the current figure: it stays as
  option A, so the new ones are judged against it.
- **Also when he likes it.** "I like the hero image you have in there but
  would like to see a few variations" is a request for options, not praise
  to bank.

## What makes a good set

- **Different ideas, not one idea restyled.** For a drug that delays
  anesthesia: the molecule docking into its protein, plain glass pieces that
  dim or hold a light, and two mice under glass. The reviewer picked the
  mice; he could not have asked for them from a description of the first.
- **Or different views, when he likes the idea.** For a brain in a glass
  shrew: the whole animal, its profile, its face; then, asked for "cute", a
  small soft one sitting up, asleep, and peeking over a ledge.
- **His suggestion is always one of them**, built as well as the others.
- **Each obeys every rule in `graphics.md`**: one lit thing in a setting,
  nothing that swarms, the cursor does something that means something, and
  the object says the right thing. An option that is only half-built wastes
  his look.
- **Three or four new ones at a time.** More than that and none gets the
  care it needs.

## How the picker works

The starter ships it, with the page's own figure as its only entry:

| File                                     | What it does                                                                                  |
| ---------------------------------------- | --------------------------------------------------------------------------------------------- |
| `art/heroes.ts`                          | The registry: each option's id, letter, name, a line on what it is and a line on the cursor   |
| `heroes/page.tsx`                        | `/<slug>/heroes`: every option running live at 1440 × 900 and 390 × 950, with those two lines |
| `heroes/[hero]/page.tsx`                 | `/<slug>/heroes/<id>`: one option alone with nothing under it (the sheet frames these)        |
| `components/HeroSwitcher.tsx`            | The pill of options shown on the page with `?hero=<id>`                                       |
| `components/ScaledFrame.tsx`             | A page shown small, for the sheet                                                             |
| `[[...tab]]/page.tsx`, `Hero`, `HeroArt` | Pass the chosen id down; production ignores `?hero=` and always shows `DEFAULT_HERO`          |

To add an option:

1. Write it in its own file beside `hero.ts` (`art/<id>.ts`, helpers in
   `art/<id>-*.ts`). It exports `createHero` like `hero.ts` and takes the
   same colours from the page.
2. Add its id to `HERO_IDS`, an entry to `HEROES` (the next letter, a short
   name, one line on what it is, one on what the cursor does) and a `case`
   to `loadHero`. Letters run in the order built and are never reused: the
   reviewer refers to options by letter.
3. Look at it alone (`/<slug>/heroes/<id>`), on the page
   (`/<slug>?hero=<id>`, with the live RFP too) and on the sheet.

Rules for an option's code:

- **It stands alone.** Any option may be chosen and the rest deleted, so it
  does not import from another option's file. Share a figure through a file
  of its own (`art/<name>-shape.ts`) that no option edits.
- **Every option fits the same space.** Give the page one function that
  returns the box the layout leaves the figure, in a file of its own, and
  fit each option inside it, so the hero's scrims (or their absence) work
  for all of them. The starter's `place` in `art/hero.ts` has that box for
  one figure: right of the text from tablet up, the top of the first screen
  on a phone. A tall figure and a wide one will both need a different
  arrangement on a phone's low band; check both sizes for every option.
- **`stillAt` is each option's own.** The sheet honours
  `?<slug>-motion=reduce` and `?<slug>-t=`, so every option can be judged as
  its still.

## Building several at once

Options are independent, so they can be built in parallel, one builder per
file, on one dev server. What kept that working:

- One person owns the registry and the plumbing. Before the builders start,
  add every new id to `heroes.ts` with a placeholder file that re-exports
  the page's own figure, so the page compiles throughout and each builder
  only ever replaces their own file.
- A half-saved file takes the whole dev server down for everyone. Write
  files whole, and keep backticks out of GLSL comments.
- Frame times measured while other builders are rendering are wrong. Measure
  again when the machine is quiet.
- Each builder looks at their own screenshots at full size (see "Looking at
  your own work" in `graphics.md`) and reports the two lines for the
  registry.

## Showing them, and after the pick

- Send a screenshot of each as it lands, then the link to the sheet. Say
  which you would pick and why in a sentence; say what you are least sure of
  in each.
- When he picks, make it `DEFAULT_HERO` straight away so the page shows it,
  and keep the others in the picker until he says the hero is settled: the
  next note is often about the one he picked.
- Once settled, delete the other options' files, `heroes/`, `HeroSwitcher`,
  `ScaledFrame`, the registry's extra entries and the `?hero=` switch in
  `[[...tab]]/page.tsx`, and update the page's row in `SKILL.md`. The launch checklist
  asks for this.
