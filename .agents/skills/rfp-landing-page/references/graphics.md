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
ears. People, bodies, animals, instruments, rooms. (Hands passed there; on
later pages pictures built round a hand were sent back: see "Things and
faces, not hands" below.) A diagram (boxes, arrows, a chart) is the last
resort, for an item that really is about a relation between numbers.

## The hero figure (`art/hero.ts`, played by `art/scene.ts`)

It is the centrepiece: the first thing seen, most of the first screen, and
what the page is remembered by. It gets the most time of anything you build.

**It does what the subject does.** Find the subject's verb and show it
happening, slowly, again and again:

| Page                                         | The verb                          | The figure                                                                                                                         |
| -------------------------------------------- | --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `/knots`                                     | A knot holds, then lets go        | A back as a thermal camera shows it; cold spots flood warm on their own and under the pointer                                      |
| `/audit`                                     | Papers are checked, some fail     | Stacks of papers standing like a city; a few turn red                                                                              |
| `/consciousness`                             | A physical state becomes a moment | A microtubule in two states at once; it settles, and a small moment of experience rises                                            |
| The page about a drug that delays anesthesia | A drug delays going under         | Two mice under glass jars in violet vapor: the plain one sleeps, the dosed one holds out; hovering a jar runs the anesthetic in it |

**It is of something.** A body, an instrument, a landscape, a specimen. The
first `/knots` hero was a field of fibres drawn into knots: atmospheric, and
"a bit abstract". The one that stayed is a person's back. If your idea is
particles, waves, a mesh or a gradient, look for the object those belong to
and draw that.

**It is one thing, not a swarm.** The first hero of the page about a drug
that delays anesthesia was a microscope's view of forty-six swimming cells.
It was accurate, and it was sent back as gross: many small things moving
about read as bugs before they read as anything else, and the feeling
arrives before any thought does. The same goes for particles that scatter,
for anything that wriggles, crawls or pulses like something alive, and for
clusters of holes or bumps. Draw one large object, or a few, and let it move
as a whole; put the change in its light and colour, not in a crowd. If the
subject really is a crowd (cells, molecules, insects), find the one object
the story can be told on.

**It says the right thing.** Before building, say in a sentence what the
object literally asserts and check it against the page's claim. On the page
about how long a human could live, a glass human whose torso was an
hourglass was liked and still sent back: an hourglass "shows time remaining
and not time extended", and the page is about extending it. The two that
replaced it show extension itself: a stair that gains gold steps past its
old top, and a sundial whose dial grows new hours. A beautiful figure of the
neighbouring idea (running out for extended, binding for what binding
changes) fails.

**Characters are welcome, and cute is a direction.** The hero called
"perfect" is two small porcelain mice under glass: round, big ears, bead
eyes with a highlight, small calm movements (a sniff, a head turn, curling
up asleep). Where the subject has an animal or a person in it, a soft figure
the visitor can like does more than an accurate one. Keep it gentle (the
mice doze and wake; nothing suffers), and reuse the same cast in the small
pictures below.

**It has a setting, and it is plainly whose it is.** Pills in empty space
were liked; pills on a lab bench say what the page is about. A brain on its
own was "nice", but not clearly an animal's, so it now sits in the animal's
head. Behind or around the object, draw the place it belongs in, large, soft
and still, so the object stays the sharpest thing on the screen.

**It answers the visitor.** The pointer (or a touch) makes the thing happen
sooner or where they point. It also happens on its own, so nobody has to
discover anything. No hint is written beside it. This is the part reviewers
play with first. The best answers let the visitor do the subject's verb
themselves (pick the pill that goes to trial, trace the cell, put a mouse
under); show the answer within half a second, and let it last a few seconds
after the cursor has gone. A figure that only leans or shifts with the
cursor has not answered.

What review of the two mice added:

- **Each part answers in its own way.** Hovering either mouse first gave it
  the drug, so both turned the same colour, and it came back as not
  intuitive. Now the roles are fixed and hovering a jar runs the anesthetic
  in that jar: the plain mouse is asleep in two seconds, the dosed one holds
  out three times as long. The visitor finds the difference themselves.
- **Cause, then effect, within a second or two**, where the cursor is. An
  effect that waits for the figure's own cycle to come round is not an
  answer.
- **It looks pressable.** The part under the cursor lifts or lights at once,
  and the canvas's cursor becomes a hand.
- **An action runs its course.** The runner calls `pointerOut` when the
  cursor leaves and also after three seconds without movement, and a phone
  gives only a tap. Start the action on hover or tap, let it finish and
  rest, and start it again if the cursor is still there and moves.
- **The other parts stay calm** while one is hovered, and the figure's own
  play takes over again a few seconds after the cursor has gone.

**It is beautiful.** One idea, drawn with care: soft edges, depth, a slow
breath of motion in the parts that are at rest, the page's own colours with
the accent on the moment that matters. The heroes that were liked at once
are tangible: an object lit from one side, with a highlight and a shadow,
that looks as if it could be picked up. Spend the time here.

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
- **One box for every option.** Where a page offers several figures, all of
  them fit the space the layout leaves: `hero-options.md` says how.
- **The point is big.** The part that carries the idea (the gold hours, the
  dosed mouse) is thick, bright and near the middle, readable from across a
  room. A dial's extra hours were first a few thin ticks in a corner.
- **Glass needs light behind it.** On a dark ground clear glass shows the
  dark through it and reads as a hole: a glass head came out as an open
  skull. Light it from inside (a pale, softly lit interior), with a bright
  thin rim and one curved highlight.
- **Hold 120 frames a second.** Measure the figure alone and on the page
  (under 8.4 ms a frame at 1440 × 900 at twice the pixels), with nothing
  else using the GPU. When a shader is slow: shade only the figure's own
  patch of the canvas, fold repeated calls (a second anti-alias take, two
  copies of an object) into loops, and cap the pixel ratio on wide canvases.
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
- **No words in it.** No readouts, no caption under it, nothing that
  explains the figure. The one exception, asked for in review: where two
  like things differ only by what was done to one of them, name that one in
  a word or two ("Epothilone B" under the dosed mouse's jar). The figure
  reports where the part is (`onLabels` in `art/scene.ts`) and the page sets
  the label in its own type over the canvas (`LABELS` in `HeroArt.tsx`), so
  it stays sharp and moves with the layout.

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
marks beside an item's labelled lines). Those two marks are an eye and a
hand pointing right; a wrench was replaced by the hand at review. Where
Lucide lacks a mark, draw it on Lucide's 24-unit grid with
`createLucideIcon`, as `Items.tsx` does for the hand.

Three sizes, all inline SVG:

| Where                         | Component      | Drawing box | Shown at                                   | Style                                         |
| ----------------------------- | -------------- | ----------- | ------------------------------------------ | --------------------------------------------- |
| The row                       | `IdeaIcon`     | 128 × 80    | 144 × 90, beside the numeral               | A small scene in the list's hand              |
| The row, large (`/megaliths`) | `IdeaIcon`     | 200 × 120   | The card's width, in a tile over the name  | As in the list: one idea, acted out           |
| The list                      | `ItemPicture`  | 280 × 124   | Half the column, in a rounded plate        | One idea, acted out: bold outline, flat fills |
| The timeline                  | `TimelineIcon` | 64 × 64     | 60 to 72px, over or beside the step's mark | One object in the same hand, with one motion  |

**One hand for all three**, and the starter draws in it: a bold dark line,
flat fills, a little shade on the far side of a shape, a soft shadow on the
floor. Its parts are at the top of `Pictures.tsx`: the line (`OUT`, and
`FINE` for a crease or a seam), the fills (`PAPER`; the second ink as
`TINT`, `TONE` and `SECOND`; the accent as `LIT`; `GREY` and `SLATE`;
`SHADE`), `Floor`, and `Limb` for a stem or a handle. The line and the fills
are the sheet's ink and paper, which are dark on light on every page, so a
picture is a light object with a dark line on a light ground or a dark one.
Thin line drawings with no fills (the starter's first hand) were sent back
on two pages. The hero may be in a medium of its own (a riso print, a
render); the small pictures stay in this hand. Reprinted in the riso hero's
two inks on `/megaliths`, they were put back.

**It shows what its title says.** Someone who sees only the picture should
be able to guess the title. A step called "The patent runs out" has a patent
and a clock in it. A step about money that cannot be earned back shows the
money: one drawn as arrows leaving a box was read as a share button. When a
picture could sit under any of its neighbours' titles, redraw it.

**The row and the timeline are in the list's hand.** On two of the later
pages flat two-ink row icons and line-drawn timeline icons were sent back as
too plain ("more engaging and animated"). A row icon is a small scene,
carrying the same few props from one idea to the next (the coin, the pill,
the trial's clipboard) so the row reads as one story; a timeline icon is one
bold object with one small motion (a sheet lifts, a balance tips, a tick is
stamped, a flask fills). On the page with the two mice the pictures reuse
the hero's own cast (its mice, jars and colours), and a small client wrapper
round each card starts its picture when it scrolls into view and plays it
again when the card is hovered or tapped.

**A list picture is one idea, acted out.** On the page about trials of
off-patent drugs the list came back from review twice as thin line drawings
that set a drug's old use beside its new one: a rebus the reader had to
decode. What passed was one object or one small scene per item, doing the
thing: a bone that breaks in the middle and comes together, a mouse beside
an absurdly large heap of sugar cubes, a drooped flower that stands back up.

- **One idea.** Not the old use beside the new one, and not three small
  things joined by a dotted line. If the idea needs an "and", draw the half
  the title is about.
- **One object.** A scanner, an arrow and an archive window was
  `/lostlight`'s first "Scan a collection"; it was replaced by one plate with
  a scan bar sweeping down it. An arrow between two objects is two ideas.
- **Joined where it is joined.** Parts drawn on a slant must meet: a
  scanner's lid drawn a few units off its hinge read as "detached" at
  review. Draw the body's top first and hang the lid on its back edge, then
  check the joints at full size.
- **Large and bold.** The object fills the height of its frame, in the hand
  above. Exaggerate (far too many candles, a heap many times the mouse) and
  let it be a little funny.
- **Acted out.** Draw the state that tells the idea (the bone mended, the
  face smiling): that is the still. The loop starts from how things were
  before, comes to the drawn state, rests there and goes back (`act()`,
  `BEFORE` and `AFTER` in `Pictures.tsx`; see "The loops"). More than one
  part may move, because the movement is the idea.
- **Things and faces, not hands.** A fist round a spoon, a pointing finger
  and stick arms thrown up were all sent back: "something about the hands
  don't feel right". Show the thing itself (the cup that shakes, the meter
  whose reading settles), and a person as a face or a head and shoulders.
  A whole person at work is the exception, when the idea is a job someone
  does: on `/megaliths` the reviewer asked for a man pouring a sack of sand
  into a mould, side on, his arms short and holding the sack.
- **Show what does it.** Where the idea is a way of making or changing
  something, the tool or the worker is in frame and larger than life. On
  `/megaliths` small scenes of a chisel chipping a block and stone poured
  into a form were "hard to discern"; a block with a corner knocked out
  beside a huge chisel that strikes, a man pouring a sack, a trowel
  spreading a coat and a crane lowering a new block were not. One big tool
  making one motion is easy to read; several small parts moving are not.
- **A measurement sits on what it measures.** A magnetometer drawn on its
  own was liked and still sent back to "include a block and be connected to
  the block": the probe rests on the stone, a cable runs to the read-out,
  and the needles swing.
- **A place by its landmarks.** "What the first witnesses in the Andes
  recorded" first had a chronicle open on a drawing of fitted stones; it
  went back for "something more relevant to the Andes". Snowy peaks behind
  the book, fitted Inca stones, a llama and a quill writing passed.
- **A colour the page's inks cannot make** is allowed where the thing is
  known by it: the ribbon's pink.
- **Cover the titles on the sheet.** A stranger should name each idea in a
  second.

**One accent.** The accent (`LIT`, with the shared soft glow) goes on the
one part the item is about: the mend, the spot that is found, the reading
that settles. The second ink gives a picture its warmth and its contrasts,
and the greys are for what is spent, switched off or only context. The
accent means on a small picture what it means on the page.

**Drawn complete.** Each picture is finished as written, in the state that
tells its idea, with no script and no animation: that is what the server
sends, what a reader without motion sees, and what you check first. The
loop is added after, and what is only there before the change is drawn with
opacity 0 (`BEFORE`).

**No words in them.** A few digits are tolerable when the picture is about
them (ages under four figures). Labels, units and legends are not: if the
picture needs a label, redraw it.

**The timeline's four icons** in the starter (a sheet that lifts with its
arrow, a balance that tips, a tick stamped on a day, a flask that fills) are
a set that may stay where a step's words match its picture. Redraw any that
does not match, in the same hand as the rest.

**Look at them large, often.** `scripts/picture-sheet.mjs <slug>` renders
every picture on its own, with its name under it, in a few seconds and
without the dev server; `--motion` adds three frames two seconds apart, so
a loop can be seen. Run it after each picture you draw. `Pictures.tsx` must
import nothing but React and `cn` for this to work. A picture component of
your own that takes a prop is shown once per value with
`--also OutcomePicture:id=build,fund,treat`.

## Figures the reader works

A figure the reader drives (`/lostlight`'s row, its plate ageing through
the years) has **one control**. "Lost suddenly, and slowly" first had a
slider under the plate, a year axis with a mark per loss, and the losses
listed under that: three views of the same years. It became one timeline
beside the plate, whose line fills as the years play and whose years can be
clicked.

**Its best moment is where the reader lands.** The figure starts on, or
quickly passes, the state that tells the idea. On a slider whose striking
change came at the far end, a reviewer had to drag all the way to see it
and expected it in the middle.

## Drawing the real thing, in SVG by hand

For each item, ask what a photograph of it would show, write the nouns
down, and draw the one that carries the idea. "Whether animals have knots":
a horse, with a few marked spots on its back. Then decide what changes: how
it was before, and how it is drawn.

- **Build a small kit and reuse it.** A face, a head and shoulders, a small
  animal, a bench, a screen, the props the row carries (a coin, a pill, a
  clipboard): write each once as a function and place it with `x`. Things
  drawn from the same kit make the pictures a set.
- **A person is a face, or a head and shoulders**: a round head, two dots
  and a mouth that can change, on a rounded bust. Leave the hands out: draw
  the thing a hand would hold, and let it move by itself.
- **An animal or an instrument** needs its silhouette right and little else:
  a mouse is a round body, a head with one big ear, a nose and a curled
  tail; a microscope is an arm, a tube, a stage and a base.
- **Keep one weight.** The outline is 2.4 in the list and about 2.2 in the
  icons, which are drawn smaller; a detail inside a shape is 1.5 to 1.8.
  Round caps and joins. Fills are flat.
- **Fill the frame.** The object takes most of the frame's height, with a
  little air at the sides. A picture that fills two thirds of its box looks
  like an icon in a plate.

When a subject is hard to draw from memory (an organ, an animal, a device),
look at a reference image first, then draw from it. A wrong silhouette is
the commonest reason a picture is sent back.

## The loops

The stylesheet (`<slug>.css`) carries a small set of loops to compose with.
Put the class on the part that changes; set `--i` for its turn in a
sequence.

A picture that acts its idea out is built from the first three, which share
one seven-second clock: before, the change, a rest on the drawn state, back.

| Class             | What it does                                                 | Use it for                              |
| ----------------- | ------------------------------------------------------------ | --------------------------------------- |
| `<p>-pic-act`     | Starts at `--from` (a transform), comes to where it is drawn | Halves that meet, a stem that stands up |
| `<p>-pic-before`  | Shows only before the change (draw the part with opacity 0)  | The crack, the frown, the grey petals   |
| `<p>-pic-after`   | Shows only after the change                                  | The mend, the smile, the tick, the glow |
| `<p>-pic-tremble` | Shakes by `--amp` about its origin, then holds still         | A cup that slops, a box shaken empty    |
| `<p>-pic-pop`     | Stands up from its foot; staggered by `--i`                  | Candles, bars, things added one by one  |
| `<p>-pic-grow`    | Grows out from its left end, holds, draws back               | A bar, a track, a measure               |
| `<p>-pic-blink`   | Lights, holds, dims; staggered by `--i`                      | Parts found one after another           |
| `<p>-pic-pulse`   | Swells, settles and rests                                    | A glow, the spot that matters           |
| `<p>-pic-draw`    | A line draws itself, holds, clears (`pathLength={1}`)        | A trace, a reading, a path travelled    |
| `<p>-pic-slide`   | Moves by `--dx`, `--dy`, rests, returns                      | A probe, a marker crossing              |
| `<p>-pic-drift`   | Sways a few pixels                                           | Breathing, liquid, something alive      |

`Pictures.tsx` has the helpers that set them: `act(from, at)`, `BEFORE`,
`AFTER`, `shake(amp, at)`, `turn(i)` and `travel(dx, dy)`. `act` and
`shake` turn about a point given in the drawing's own units.

Every part that moves belongs to the picture's one change. A second thing
moving for its own sake reads as noise. Add a keyframe of your own when a
subject needs it (sand that runs, a hand going round a dial), written the
same way: inside `prefers-reduced-motion: no-preference`, five to eight
seconds with a rest in it, moving only `transform`, `opacity` or
`stroke-dashoffset`.

In the row, each list item sets `--n`, its place in the row, and every loop
adds it to its delay, so the icons play from left to right; the timeline's
icons set it themselves. The acting loops wait their turn where the
picture's `svg` carries `<p>-seq`, as both do. `--i` stays free for a
part's turn inside its own picture.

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
- Open the hero's screenshots at full size, not on a sheet of thumbnails. A
  figure that passed small read as an open skull at full size.
- Photograph a hover as a sequence (before, half a second in, two seconds
  in, after leaving) for each part that answers the cursor, and on a phone
  with a tap. Motion judged from one frame hides what the hover does.
- Run the inspector with `--reduced-motion`: nothing may be blank or caught
  mid-way.
- A browser pane that is hidden or in the background throttles animation to
  about a frame a second. Judge motion in a visible window, or trust the
  hold switch.
