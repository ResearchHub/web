# The pictures

The page is read through its pictures first. There are two kinds: one large
figure in the hero, and a small animated picture for every item on the page.
This file says what each must do, how to make them, and the rules for motion
and accessibility that all of them follow.

Contents: what a picture is for · the hero figure · the small pictures ·
drawing the real thing · the loops · motion rules · accessibility · the
share image · looking at your own work.

## What a picture is for

A picture earns its place by saying what its item is about before the words
are read. Test: cover the title; can a stranger say what it shows? A picture
that passes needs no caption, which is why the pages carry none.

**Draw the thing, not a diagram of it.** On `/knots` the pictures sent back
for redrawing were the more abstract ones, and what replaced them were
scenes: two hands pointing at a spot on a back; four people standing in a
row from child to old; a horse with its sore spots; a forearm with a needle
in it; blood vessels drawn as vessels; a head given a skull, a jaw and
ears. People, bodies, animals, instruments, rooms. A diagram (boxes, arrows, a chart) is the last resort,
for an item that really is about a relation between numbers.

## The hero figure (`art/hero.ts`, played by `art/scene.ts`)

It is the centrepiece: the first thing seen, most of the first screen, and
what the page is remembered by. It gets the most time of anything you build.

**It does what the subject does.** Find the subject's verb and show it
happening, slowly, again and again:

| Page             | The verb                          | The figure                                                                                    |
| ---------------- | --------------------------------- | --------------------------------------------------------------------------------------------- |
| `/knots`         | A knot holds, then lets go        | A back as a thermal camera shows it; cold spots flood warm on their own and under the pointer |
| `/audit`         | Papers are checked, some fail     | Stacks of papers standing like a city; a few turn red                                         |
| `/consciousness` | A physical state becomes a moment | A microtubule in two states at once; it settles, and a small moment of experience rises       |

**It is of something.** A body, an instrument, a landscape, a specimen. The
first `/knots` hero was a field of fibres drawn into knots: atmospheric, and
"a bit abstract". The one that stayed is a person's back. If your idea is
particles, waves, a mesh or a gradient, look for the object those belong to
and draw that.

**It answers the visitor.** The pointer (or a touch) makes the thing happen
sooner or where they point. It also happens on its own, so nobody has to
discover anything. No hint is written beside it.

**It is beautiful.** One idea, drawn with care: soft edges, depth, a slow
breath of motion in the parts that are at rest, the page's own colours with
the accent on the moment that matters. Spend the time here.

How to build it:

- **Medium.** A 2D canvas for drawn figures; a WebGL fragment shader for
  anything that glows, blends or flows (the thermal back is one shader over
  the whole canvas: a few rounded shapes for the body, a list of spots, and
  a colour ramp). three.js only if the figure is truly three-dimensional; it
  is heavy.
- **The runner.** Write a `Scene` (`resize`, `step`, `draw`, optional
  `pointer` and `pointerOut`, and `stillAt`) and hand it to `play`. The
  runner sizes the canvas, caps the pixel ratio at 2, pauses the loop off
  screen and in a hidden tab, clamps the frame step so a throttled tab never
  jumps, tells the scene when the pointer leaves or goes idle, and draws a
  single still where motion is not welcome.
- **Seed it.** Use `mulberry(seed)`, not `Math.random()`, so the figure is
  the same on every visit and in every screenshot.
- **Place it.** From tablet up it stands in the right 42% of the screen,
  behind the text's scrim; below 768px it fills the top 40% of the first
  screen. On a phone the canvas is the whole hero, which is taller than the
  screen, so `resize` also gives `screen`, the height the first screen
  shows: place the phone figure in a share of that, not of the canvas (the
  starter's `place` shows how). Check that nothing important sits under the
  headline or the box.
- **Open on something happening.** The first three seconds are all most
  visitors see, and what every screenshot is taken from. Do not start with
  an empty stage and a slow build: start part-way into the play.
- **`stillAt`** is the second of its play at which one frame says the most:
  mid-release, not the empty start. That frame is what a reader who asked
  for less motion sees, and what the share image is taken from. Find it by
  holding the figure at a few moments (`?<slug>-t=2`, `=5`, `=9`) at both
  sizes, and pick one that is good at both.
- **It loads late and fails soft.** `HeroArt.tsx` imports the art module in
  an effect, fades the canvas in over the page's ground once a frame is
  drawn, and on any error leaves the plain ground. The hero must read with
  no figure at all (`?<slug>-art=off`).
- **Colours come from the page.** The runner hands the scene the page's
  ground, raised surface, text colour, accent and second ink, read from the
  CSS variables. Draw with those and with shades of them; do not hard-code a
  second palette. If the figure needs one more colour, add it as a variable
  in the stylesheet and pass it the same way.
- **Scrims.** The hero lays gradients in the ground colour over the canvas
  so the text reads: solid under the text column, gone by two thirds of the
  width. Keep the figure right of 58% of the width from tablet up, and look
  at 1024 wide, where the two are closest. This suits a figure that fades
  into the page. A figure
  with an edge of its own (a sheet, a plate, a window) should be placed
  clear of the text and have the scrims removed.
- **One trap.** A `Path2D` built with `addPath` from shapes wound in
  opposite directions cancels where they overlap. Wind them the same way.
- **No words in it.** No labels, no readouts, no caption under it.

The headline's emphasised word is set in the display face's italic, so pick
a face that has one
(`node_modules/next/dist/compiled/@next/font/dist/google/font-data.json`
lists every Google face with its styles). It may move too (on `/knots`, "release?" eases its
letters apart and back). If it does, its box must keep the width of its
widest moment so the headline never re-wraps: animate `letter-spacing` and
give back the difference with a matching `margin-right`, and reserve the
width with `display: inline-block`.

## The small pictures (`components/Pictures.tsx`)

**One per item, each its own.** Every idea in the row, every item in the
list, every step of the timeline. Eleven items means eleven different
pictures. Do not reuse one with a colour changed, and do not use an icon
library for them (lucide is for controls: arrows, the plus, the two small
marks beside an item's labelled lines).

Three sizes, all inline SVG:

| Where        | Component      | Drawing box | Shown at                                   | Style                                            |
| ------------ | -------------- | ----------- | ------------------------------------------ | ------------------------------------------------ |
| The row      | `IdeaIcon`     | 64 × 64     | 76px, beside the numeral                   | Flat shapes in two inks, the accent on one part  |
| The list     | `ItemPicture`  | 280 × 124   | Half the column, in a rounded plate        | Line drawing: a small scene                      |
| The timeline | `TimelineIcon` | 64 × 64     | 60 to 72px, over or beside the step's mark | Line drawing: one object, the accent on one part |

**One line, one accent.** Draw everything in the text colour at reduced
opacity (`INK`, and `FAINT` for what is only context), a second ink for a
contrast the picture needs (`SECOND`), and the accent (`ACCENT`, with the
shared soft glow) on the one part the item is about: the spot that is found,
the reading that changes, the thing that is new. The accent means on a small
picture what it means on the page.

**Drawn complete.** Each picture is finished as written, with no script and
no animation: that is what the server sends, what a reader without motion
sees, and what you check first. Motion is then added to the accented part
only.

**No words in them.** A few digits are tolerable when the picture is about
them (ages under four figures). Labels, units and legends are not: if the
picture needs a label, redraw it.

**The timeline's four icons** in the starter (an application sent, a
balance, a question and a tick, a flask) are a set that may stay where a
step's words match its picture. Redraw any that does not match, in the same
hand as the rest.

**Look at them large, often.** `scripts/picture-sheet.mjs <slug>` renders
every picture on its own, with its name under it, in a few seconds and
without the dev server; `--motion` adds three frames two seconds apart, so
a loop can be seen. Run it after each picture you draw. `Pictures.tsx` must
import nothing but React and `cn` for this to work. A picture component of
your own that takes a prop is shown once per value with
`--also OutcomePicture:id=build,fund,treat`.

## Drawing the real thing, in SVG by hand

For each item, ask what a photograph of it would show, write the nouns
down, and draw those. "Whether animals have knots": a horse, a hand on its
back, a few marked spots. Then choose the one part that moves.

- **Build a small kit and reuse it.** A standing person, a seated person, a
  hand, a bench, a screen, a probe: write each once as a function and place
  it with `x`. The starter's `Person` is one. Figures drawn from the same
  kit make the pictures a set.
- **A person** is a head and a few strokes: a circle, a spine, shoulders,
  legs; or a head over a rounded torso when seated or seen from behind.
  Give a body its landmarks when it is the subject (a jaw, ears, a spine,
  shoulder blades), so it reads as a body and not a shape.
- **An animal or an instrument** needs its silhouette right and little else:
  a horse is its neck, back, belly and four legs with the joints in the
  right places; a microscope is an arm, a tube, a stage and a base.
- **Keep one weight.** Stroke 1.4 in the list pictures and 1.6 in the icons,
  round caps and joins, no fills except the accent's glow and flat shapes in
  the row icons.
- **Leave air.** A picture fills about two thirds of its box.

When a subject is hard to draw from memory (an organ, an animal, a device),
look at a reference image first, then draw from it. A wrong silhouette is
the commonest reason a picture is sent back.

## The loops

The stylesheet (`<slug>.css`) carries a small set of loops to compose with.
Put the class on the accented part; set `--i` for its turn in a sequence.

| Class           | What it does                                          | Use it for                                 |
| --------------- | ----------------------------------------------------- | ------------------------------------------ |
| `<p>-pic-blink` | Lights, holds, dims; staggered by `--i`               | Parts found one after another              |
| `<p>-pic-pulse` | Swells, settles and rests                             | A glow, a heartbeat, the spot that matters |
| `<p>-pic-draw`  | A line draws itself, holds, clears (`pathLength={1}`) | A trace, a reading, a path travelled       |
| `<p>-pic-slide` | Moves by `--dx`, `--dy`, rests, returns               | A probe, a hand, a marker crossing         |
| `<p>-pic-drift` | Sways a few pixels                                    | Breathing, liquid, something alive         |

One or two per picture is enough. A picture where everything moves reads as
noise; one where a single part moves reads as its point. Add a keyframe of
your own when a subject needs it (a wheel turning, a lid opening, a light
that crosses once and is gone), written the same way: inside `prefers-reduced-motion: no-preference`, five to eight
seconds with a rest in it, moving only `transform`, `opacity` or
`stroke-dashoffset`.

In the row, each list item sets `--n`, its place in the row, and every loop
adds it to its delay, so the icons play from left to right. `--i` stays
free for a part's turn inside its own picture.

Two one-shot sequences play when their section scrolls in, using `Sequence`
from `app/consciousness/components/Motion`: the sheet in "How to apply"
writes itself part by part, and the same pattern suits any picture that
assembles once. The server renders the finished state; the sequence only
"arms" (hides its parts) where script runs and motion is welcome, then runs.

## Motion rules, for everything on the page

- **Slow.** Loops take 5 to 8 seconds, with a rest in them. The hero's cycle
  is longer. Nothing flashes, bounces or spins for attention.
- **Stills.** Every loop sits inside `@media (prefers-reduced-motion:
no-preference)`. With reduced motion the small pictures are their drawn
  state and the hero draws its `stillAt` frame. To see the whole page that
  way, run the inspector with `--reduced-motion`; the page's own
  `?<slug>-motion=reduce` switch stills the hero only.
- **Off screen, nothing runs.** The hero's loop stops when its canvas is off
  screen or the tab is hidden (the runner does this). Do not start a second
  `requestAnimationFrame` loop for a section figure without the same care.
- **Text never moves because a picture did.** Animate `transform`,
  `opacity` and dash offsets only; never width, height, margin, font size or
  anything that changes layout. A picture's box is fixed by its `viewBox`.
  (A small decoration that is absolutely positioned, like the light on the
  timeline's track, may move by `top` and `left`: nothing depends on where
  it is.)
- **Text is never dimmed on its way in.** The scroll reveal is a short rise
  only (`<p>-reveal`): a faded line just above the fold reads as greyed-out
  text, and was reported as a bug.
- **The page works with no script.** Sections are server components; the
  pictures are in the HTML; only the hero's canvas, the row's arrows and the
  bar need script.

## Accessibility

- A small picture that sits beside text saying the same thing is
  `aria-hidden`. A picture that says something its text does not (the sheet
  in "How to apply") is `role="img"` with an `aria-label` that describes it.
- The hero's canvas is `aria-hidden`; the headline and paragraph carry the
  meaning.
- Never draw invented data as if it were measured: no axes with numbers, no
  plotted results. A trace is a shape, not a chart.
- Text and controls keep a contrast of at least 4.5:1 on the ground,
  including over the hero figure through its scrim. Check the box and the
  top-right link against the brightest frame of the figure.
- The row is a focusable region that scrolls with the keyboard; its arrows
  are real buttons. The FAQ is `<details>`.

## The share image

At launch: a 1200×630 screenshot of the hero at its `stillAt` frame, with
the box, the paragraph and the bar hidden, saved as
`public/<slug>/og.jpg` and passed as `image` in `layout.tsx`. It carries the
headline and the figure and no amount or status, which change after the
image is made.

## Looking at your own work

- Run `scripts/picture-sheet.mjs <slug> --motion` and open the stills and
  the three frames. Cover each name: can you say what the picture is of?
  Does one part, and only one, change between frames?
- Look at the list's pictures as a set: do they share one hand, and can you
  tell them apart at a glance?
- Run `scripts/inspect-page.mjs` and open every sheet, at both sizes. It
  counts the pictures in each section and how many of them move, and how
  many are still the starter's placeholder.
- Hold the hero at three moments with `?<slug>-t=2`, `=6`, `=12` and look at
  each on a phone-sized screen: is the figure whole, and clear of the
  headline?
- Run the inspector with `--reduced-motion`: nothing may be blank or caught
  mid-way.
- A browser pane that is hidden or in the background throttles animation to
  about a frame a second. Judge motion in a visible window, or trust the
  hold switch.
