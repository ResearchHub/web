---
name: rfp-landing-page
description: Build a bespoke, picture-led landing page for one ResearchHub RFP (like /consciousness, /audit and /knots) from the funder's call: the standard layout, the copy rules, the hero figure and the small animated pictures, a look of its own, and the wiring to the live RFP. Use whenever asked to make, design, redo or "do another" RFP landing page, campaign page, call page or funder page for a request for proposals, or to check one against the house format.
---

# RFP landing page

A landing page stands in for one RFP's ordinary page. A stranger should
understand within a few seconds what the funder wants to find out, mostly
from pictures, and then do one of two things: apply, or add money. Every page
has the same skeleton and the same plumbing, and a look of its own drawn from
its subject.

The person who reviews these (Kobe) looks at them on a desktop and on a
phone and reacts to what he sees. On the last page nearly every note was to
take text away or to make a picture more literal. So two things decide
whether a page is close on the first pass: **very few words**, and **an
animated picture for every item**. Both are built into the steps below as
defaults. Break one only with a reason you can say in a sentence.

On the four pages after that, the notes were about the hero. (Those four
are `/epothilone` and `/generics`, which have launched, and `/connectome`
and `/longevity`, which are in review. Elsewhere this skill names them by
subject: a drug that delays anesthesia, trials of off-patent drugs, mapping
a shrew's brain, and how long a human could live.) One made of many small things
swimming about was sent back as gross: it reads as bugs. The ones he liked
are a single lit object, in a setting that says what it is, that answers
the cursor. Step 5 has those rules.

Three more things came out of those pages. He settles a hero by choosing
between several built ones, so the starter carries a picker
(`references/hero-options.md`). He sent back a figure he liked because its
metaphor said the wrong thing. And he sent the small pictures back twice
until each was one bold idea, acted out and animated; the starter now draws
in that hand.

## The pages that exist

| Route            | Look                                                                                                                                                            | Hero figure                                                                                                                                                                                                                                                    | Where it leaves the format                                                                                                                                                                                                                                          |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/knots`         | A thermal camera at night: near-black, a cool-to-warm ramp where warm means released. Cormorant, DM Mono. Prefix `k`.                                           | WebGL: a thermal image of a back whose cold knots flood warm                                                                                                                                                                                                   | Nowhere. It is the format. Its proposals are letters of intent, so that tab is "Submissions"; dark throughout (`dark`, `TABS_THEME`).                                                                                                                               |
| `/consciousness` | A risograph poster: warm paper, ResearchHub blue, pink. Bricolage Grotesque (and Fraunces). Prefix `o`.                                                         | Canvas: a microtubule, with moments of experience rising from it                                                                                                                                                                                               | It raises money toward a goal (see "A page that raises toward a goal" in `references/layout.md`). It still has captions under its figures: older, do not copy. The tabs were first built here: its discussion is "Theories", and it still has its own copy of them. |
| `/audit`         | A marked-up proof: cream paper, red pencil, blue check. Newsreader, IBM Plex Mono. Prefix `a`.                                                                  | three.js: stacks of papers, some flagged red                                                                                                                                                                                                                   | Also a raise. It still has a numbered label over each section and footnoted small print: older, do not copy.                                                                                                                                                        |
| `/lostlight`     | A glass plate on a light box: pale grey-green ground, blue-black ink, amber for a flash, under a dark night hero. Instrument Serif, Courier Prime. Prefix `ll`. | Canvas: the 1950 plate and one taken six days later, held up under the Milky Way with date tabs, nine flashes ringed, a magnifier and its twin lens touring them                                                                                               | A prize competition: prizes in the box and a prize section right after the hero. Its row's figures are worked by the reader (`IdeaFigures.tsx`). Its proposals tab is "Submissions"; the bar and tabs take the night hero's colours (`heroClassName`).              |
| `/bpc157`        | A weighing room in clinical daylight: pale steel-grey ground, slate ink, one warm amber that is the peptide itself. Bodoni Moda, Azeret Mono. Prefix `bp`.      | Canvas: a steel two-pan balance on a lab bench, Benefits and Risks engraved on its pans, rocking gently over a glowing vial of BPC-157                                                                                                                         | Nowhere.                                                                                                                                                                                                                                                            |
| `/epothilone`    | A journal's figure page: pale sage, violet for the anesthetic, marigold for the drug. Spectral, JetBrains Mono. Prefix `eb`.                                    | Canvas 2D: the reported result as a results figure (extra seconds to lose the righting reflex: saline, epothilone B in mice and in rats) with an open dashed bar for the replication; the cursor sets where it might land and a note says what that would mean | No scrims: the figure is one object with an edge of its own. The list is the call's three awards. The list opens with the three award ceilings in view, and "The call in detail" sits above the FAQs.                                                               |
| `/fanzor`        | Warm paper, blue protein ribbons and a copper guide. Source Serif 4 and Fragment Mono. Prefix `fz`.                                                             | WebGL shows the folds on a DNA strand. The pointer moves the focus along the strand.                                                                                                                                                                           | The proposed award and the live amount raised are separate. Four illustrations show the study without tying it to payments.                                                                                                                                         |
| `/megaliths`     | A two-ink risograph print: warm off-white paper, purple for the evidence that decides, orange as the second ink. Alegreya, Azeret Mono. Prefix `mg`.            | SVG: a riso print of the sun, a pyramid and a wall of fitted stones, each ink a touch off register; the cursor pulls the two inks apart                                                                                                                        | One funder put up all the money, so the box, the bar and the Submissions panel (`amountLabel`) say "funding", not "raised", and the funder is named in the box, as on /lostlight. Its proposals are letters of intent, so that tab is "Submissions".                |
| `/generics`      | A pharmacy counter: mint-white, bottle green, emerald for "in trial". DM Serif Display, Cutive Mono. Prefix `gx`.                                               | WebGL: eleven pills on a lab bench, glassware out of focus behind; one at a time lifts and turns emerald, and the cursor picks one                                                                                                                             | A raise listed with its goal as its award, so `rfpView` counts only what backers gave. No tax line: its RFP takes no DAF gifts.                                                                                                                                     |
| `/connectome`    | A connectomics render: blue-black, magenta for "traced". Red Hat Display, Red Hat Mono. Prefix `cn`.                                                            | WebGL2: a glass shrew with its brain inside as wired cells, traced in colour; the cursor traces, and the nose turns toward it. Five options to choose from with `?hero=`: four views of it, and a whole mouse beside a floating map of its brain's wires       | In review, not launched. No RFP yet: ResearchHub's own case. One labelled line per item.                                                                                                                                                                            |
| `/longevity`     | An engineer's blueprint: cyanotype blue, white line, coral-gold for "repaired". Playfair Display, Space Mono. Prefix `lv`.                                      | WebGL: a person climbs a stair of years, each step marked with its age, to a post at 122; past it, gold steps keep arriving and the cursor lays them                                                                                                           | In review, not launched. No RFP yet: ResearchHub's own case. Squared corners.                                                                                                                                                                                       |

Run the first three and look at them on a desktop and a phone before
designing another: they are the ones that launched. `/knots` is the one that went through the most review; where the
three differ, follow it. `/consciousness` is the model for the plain
sections (FAQs, About ResearchHub). Add a row here when a page launches.

Do not start from a copy of one of them. Start from the starter (step 2):
it is the same structure with nothing of another page's subject left in it.

## The format, top to bottom

```
With the RFP loaded the page is TABS, each at its own address (RfpTabs):
  ← logo                                         How to apply ↓  (⋯)
  The call · Discussion (+) · Proposals (faces) · Activity (phones only)
  ── pinned at the top once scrolled to ──────────────────────────────

THE CALL, /<slug>                                         ┊ ACTIVITY, docked
HERO, one screen, under the bar and tabs                  ┊ beside the call
  (logo) Backed by <funder>               ┌────────────┐  ┊ from tablet up:
  Headline, eight words or fewer          │ THE FIGURE │  ┊ who funded,
  One paragraph, two or three sentences   │ one lit    │  ┊ proposed or
  ┌──────────────────────────────────┐    │ thing that │  ┊ commented,
  │ $150,000 raised                  │    │ does what  │  ┊ newest first;
  │ (faces) 5 backers (faces) 2 prop…│    │ the subject│  ┊ folds to faces
  │ [          Apply →           ]   │    │ does and   │  ┊
  │ [ + Fund ] [ Join the discussion]│    │ answers the│  ┊
  │ ✓ Tax deductible on qualifying…  │    │ cursor     │  ┊
  └──────────────────────────────────┘    └────────────┘  ┊
                                (phones: bar and tabs, figure, then text)
PRIZES, on a prize competition only: a podium of the places, what either answer means
ONE TO THREE SECTIONS that set up the question, each a headline and pictures
  default: a row of ideas scrolled sideways: numeral, icon, name, a sentence or two
THE LIST: what the call is looking for
  picture | text, sides alternating, one animated picture per item
  ends with an invitation and [ Apply → ]
HOW TO APPLY: the parts of an application as actions, beside a graphic  [ Apply → ]
  then what happens next: a timeline, a small picture per step, no dates
FAQs: eight, one line each, opened for a short answer
ABOUT RESEARCHHUB
REFERENCES
One-line footer

DISCUSSION, /<slug>/discussion: the RFP post's comments. "Ask a question
  about this call, or share an idea", a box to write in, then the comments
PROPOSALS, /<slug>/proposals: every proposal, newest first,
  beside what has been raised and the top backers with their amounts; the
  box's proposals line opens it
ACTIVITY, /<slug>/activity, phones only: the docked column as a tab

A BAR pinned to the bottom once the hero's buttons scroll away (on Proposals,
  that tab's button): faces or the funder's logo · amount raised · Open ·
  Join the discussion · both buttons (phones: Apply · Fund · Discuss)

With no RFP yet: the call alone, its hero with a header of its own
  (← logo … How to apply ↓), and the bar.
```

`references/layout.md` says, for each of these, what it is for, what goes in
it and what must stay out. Read it before writing or building any section.
A page that raises money toward a goal has a different box and button
order; the same file says how, and the starter builds it (`--raise`).

## What you need before starting

1. **The call's full text.** Pasted, or the RFP's post on ResearchHub
   (`https://api.researchhub.com/api/researchhubpost/<id>/`, field
   `full_markdown`, which is HTML).
2. **The funder's own material**: site, paper, data. Read all of it,
   including the pages it links to. The call often points there for the
   detail the page needs (on `/knots` every study's detail came from the
   funder's site, two links from the call).
3. **A route slug**, one short word (`knots`), and a two- or three-letter
   CSS prefix no other page uses. Any letters will do: the prefix has
   nothing to do with the look, so pick it now.
4. **The RFP's post id on production**, if it is live. If not, build without
   one and set it at launch.
5. **Three decisions that are the requester's, not yours.** Ask once, at the
   start, in one message. If there is no answer, build on the default and
   put the open decision at the top of your report.
   - _Does this pool's tax line apply?_ "Tax deductible on qualifying
     contributions" is a claim about one RFP's pool. Default: shown, and
     flagged as unconfirmed.
   - _Is any part of the call to be left off the page?_ Default: nothing.
     Shortening is your job; dropping a question, an item or a condition the
     call states is not (see `references/copy.md`).
   - _Is this a raise toward a goal?_ If ResearchHub is collecting toward an
     amount by a date, you need both figures, and you start the page with
     `--raise`. Default: no; the page asks first for applications, as
     `/knots` does. If the call pays prizes for finished work instead, it
     is a prize competition: see "A prize competition" in
     `references/layout.md`.

Do not ask anyone to choose the design. Choose, build it, and show it.

## How to work

### 1. Find the point

Write one sentence a stranger should leave with, in the funder's terms, and
the one thing the page asks of them. For `/knots`: "Some knots let go in
seconds and no one has recorded that moment; write a one-page letter saying
what you would measure."

Then sort everything the call says into where it will live:

| The call says…                                       | It goes in…                        |
| ---------------------------------------------------- | ---------------------------------- |
| What is not known, and why it matters                | The hero's paragraph               |
| The competing ideas, the background, the parts of it | The row (or another setup section) |
| What the money would make possible (a raise)         | The setup section                  |
| What the funder would like to see done               | The list, one row per thing        |
| What an application must contain, and how long it is | How to apply                       |
| What happens after applying                          | The timeline                       |
| Who may apply, deadline, money, judging, conditions  | FAQs                               |
| What the call's own terms mean, which cases it means | A FAQ                              |
| Work by others that the call rests on                | References                         |

Anything that fits nowhere is either a FAQ or something to raise with the
requester. Nothing is dropped silently.

Two things this sorting gets wrong if you let it:

- **It makes sections.** The page has one setup section, the list, and "How
  to apply". A raise with a case to make has two setup sections: the case,
  and what the money makes possible. Any other second section needs a reason
  you can put in your report. On `/knots` a section defining what a knot is was built, and cut
  at review: it became one FAQ.
- **It makes a list out of anything.** The list is for several of one kind
  of thing the funder wants done. When the call lists nothing of the kind,
  see "What the list is when the call lists nothing" in
  `references/layout.md`.

### 2. Start the page

```bash
node .agents/skills/rfp-landing-page/scripts/new-page.mjs <slug> --prefix <letters> [--raise]
```

This writes `app/<slug>/` with the whole format above already working and
wired to the live RFP, in a deliberately unfinished look (greys, system
faces, pictures marked with a cross), and registers the page in
`components/RfpLanding/landings.json`. It also carries the hero picker for
review (`art/heroes.ts`, `/<slug>/heroes`, `?hero=<id>`), with the page's own
figure as its only option. **Restart the dev server afterwards:**
the registry is read when the server starts. With `--raise` the box, the
buttons and the bar take the raise's form, and "Talk to us" is added.

Once the RFP loads, the page is already tabs: the call, Discussion,
Proposals and the docked activity, from the shared kit
(`components/RfpLanding/tabs`; "The tabs" in `references/layout.md`). The
page passes its colours, its hero (with `underTabs`), the call's sections,
the Proposals tab and its bar; it builds none of the tabs itself. A call
with its own word for proposals names that tab in `TABS` (`proposalsLabel`).

What is left is exactly the work that makes the page: its words, its look,
its hero figure and its pictures. `grep -rn "TODO\|STARTER" app/<slug>`
lists the places (two `TODO(launch)` lines stay until launch). Add or remove
sections in `[[...tab]]/page.tsx` (the `call` fragment) to fit the call; do
not rebuild the plumbing.

### 3. Write the words, in `data/content.ts`

Read `references/copy.md` first. Every word that is the page's own lives in
this one file and is written before any picture is drawn. (If you change
the shape of something here, such as a new field on an idea, change the
component that reads it in the same step, or the page stops compiling.) The
rules that matter most:

- **Start short.** First drafts of the last page were cut by a quarter, then
  cut again. Ceilings: headline 8 words; hero paragraph 25 to 45; an idea in
  the row about 30; an item in the list about 90 in all; a FAQ answer one or
  two sentences. A whole page with an eleven-item list is about 1,700 words.
  These are ceilings, not targets: where the call gives an item a line, the
  item is a line.
- **The headline is what the call is for, plainly.** "Test the drugs whose
  patents have expired." replaced "Who tests a drug nobody owns?", which was
  "related but ... not punchy enough". If the requester can say the aim in
  one sentence, that sentence is the headline.
- **A section's headline is its only title.** Nothing above it (no label, no
  number, no status; the hero's "Backed by" line, which the live RFP fills,
  is the one exception), no subtitle under it or under any item. A lead
  under a headline is optional, is one or two short sentences, and says what
  the headline cannot; one that only describes the section ("They are listed
  in the order…") is cut.
- **No small print.** No captions or footnotes under figures, no "known as"
  or provenance lines, no disclaimers, no strip of terms under the hero, no
  closing note. A fact a reader needs goes in the section it belongs to or
  in a FAQ, once.
- **Shorten; never add or strengthen.** No claim, number, example or benefit
  the funder did not write. Their hedges ("as far as is known", "might")
  stay.
- **Plain words, and actions.** Write for a general reader. The parts of an
  application are things to do ("Describe your study"), not topics ("What
  you would do").
- **Call it what the call calls it.** If the call asks for a letter of
  intent, every button, heading and answer says so (`DOCUMENT_NAME`,
  `APPLY_LABEL`), and so does the workspace (`documentName` in the guide).
  The exception is jargon: a "pre-registration" became a "submission" on
  `/lostlight`, and a "loupe" a "magnifier".
- **Keep the reader on the page.** No links to the funder's own site: what a
  reader would have followed a link for goes on the page, shortened.
- **No live figures in the words.** What has been raised, who funds it and
  whether the call is open come from the live RFP, never from this file.
  What the RFP does not hold may be typed: an award size the call states (a
  FAQ), a raise's goal (`data/rfp.ts`), a sourced figure with its reference.
- **A FAQ answers something.** Keep a standard question only if the call or
  the requester answers it; "the call does not say" is a question to delete.

### 4. Choose the identity

Ask what an instrument, a document or an artefact from this field looks
like, and make the page that. A literature audit is a marked-up proof. A
question about blood returning to tissue is a thermal camera at night. Do
not start from "a nice landing page".

It must differ from every row of the table above on all three of:

- **Ground**: light or dark, and its hue.
- **Type**: a display face and a label face that no other page uses, from
  `next/font/google`. The display face needs a true italic: the headline's
  last word and the row's numerals are set in it. Body text and controls
  stay in Geist.
- **What the accent means.** Decide what colour _says_ on this page and use
  it only for that. On `/knots` warmth means released, acted on or open, and
  appears nowhere else. An accent that means something makes every picture
  easier to read; an accent used as decoration makes the page look like the
  others.

Write it into the variables at the top of `<slug>.css` (delete the
`--rfp-starter-identity` marker with the starter values), the two faces in
`layout.tsx`, and `ON_DARK` in `components/Parts.tsx`. Say in the comment at
the top of the stylesheet what the look is and where the accent may appear.

Three uses of the accent are the format's own and stay: the filled button,
the headline's last word, and "Open". In a picture the accent is on the part
the item is about. Everything else the format colours (numerals, a raise's
track, link underlines and hovers, the timeline, the tax line) takes a
variable of its own, `--<prefix>-mark`, which starts as the accent: give it
a quieter colour when the accent means something those should not claim.

The rest of the look is not variables: corner radii, shadows and the box's
glass are classes in `HeroCard.tsx`, `Items.tsx` and `Sections.tsx`. Change
them there if the page is not rounded glass. The sheet of paper in "How to
apply" has two variables of its own.

### 5. Build the hero figure, in `art/hero.ts`

The figure is the centrepiece of the page and the thing a visitor remembers.
Name the verb of the subject (knots _let go_; papers _are checked_; a signal
_arrives_) and build a figure that does it, slowly, on its own and again
under the pointer. Prefer the thing itself (a body, an instrument, a place)
to an abstraction of it: the first `/knots` hero was a field of fibres and
was called "a bit abstract"; the one that stayed is a back. Canvas or WebGL,
played by the runner in `art/scene.ts`. `references/graphics.md` has the
method and the rules.

Five rules came out of review and are not optional:

- **Nothing that makes the skin crawl.** No swarm of small things that
  swim, crawl, wriggle or scatter: many little things moving about read as
  bugs, whatever they are. No clusters of holes or bumps either. Draw one
  large thing (or a few) that moves as a whole.
- **It answers the cursor, and the answer means something.** The visitor
  does what the subject does: puts a mouse under, picks the pill, traces
  the cell. A cursor that moves over the figure and changes nothing is a
  miss.
- **It is plainly what it is.** Give the object its setting (pills sit on a
  lab bench) and show whose it is (a brain sits in the animal's head).
- **It says the right thing.** Say in a sentence what the object literally
  shows, and check it against the page's claim. A glass human whose body was
  an hourglass was liked and still sent back: an hourglass "shows time
  remaining and not time extended".
- **Hovering explains itself.** Each part answers the cursor in its own way,
  at once, where the cursor is. On the page about a drug that delays
  anesthesia two mice sit under glass jars: hover the plain mouse's jar and
  it sleeps in two seconds; hover the dosed one's and it holds out. If you
  have to say what the hover did, it has not worked.

Where the subject has an animal or a person in it, a small soft character is
welcome: those two round porcelain mice are the hero called "perfect".

Something should already be happening in its first three seconds: that is
all most visitors see, and what every screenshot is taken from. While you
build it, look at it every few minutes:

```bash
node .agents/skills/rfp-landing-page/scripts/inspect-page.mjs "http://localhost:<port>/<slug>" --hero --t 2,6,12 --out <scratch dir>
```

That photographs only the first screen, at 1440, 1024 and 390 wide, with the
figure held at each of those seconds. The 1024 picture is where text and
figure have the least room.

Build one first. In your report, name it and the two other ideas you
considered in a line each. When the hero comes back from review (or he asks
for variations of one he likes), do not swap it for another: build his
suggestion and two or three more ideas as options beside it in the picker,
so he chooses by looking. `references/hero-options.md` says how.

### 6. Draw a picture for every item, in `components/Pictures.tsx`

Every idea in the row, every item in the list and every step of the timeline
gets its own small animated picture: inline SVG in one bold hand (a dark
outline, flat fills, a little shade), drawn complete in the state that tells
the idea, with a loop that acts it out from how things were before. One idea
per picture, large in its frame and exaggerated where that helps: a bone
that breaks in the middle and comes together, a mouse beside an absurdly
large heap of sugar cubes. Thin line drawings that set two things side by
side to be decoded were sent back twice.

Draw the real thing the item names (an animal, an instrument, a vessel; a
person as a face or a head and shoulders, not hands, which were sent back).
A picture shows what its own title says: a step about a patent running out
has a patent and a clock in it. The row's steps carry the same few props so
they read as one story, and where the hero has characters the pictures reuse
them. No picture carries a caption, and no two items share one. Method,
sizes and the loop classes are in `references/graphics.md`.

After each picture, look at it large:

```bash
node .agents/skills/rfp-landing-page/scripts/picture-sheet.mjs <slug> --out <scratch dir> --motion
```

It renders every picture on its own with its name under it, in a few
seconds and without the dev server. On the page's own sheets a picture is
too small to judge.

### 7. Wire and register

The starter has already done most of this. `references/wiring.md` lists what
it did and what remains: the workspace guide, the metadata, the env variable
for previewing a live RFP, and the launch steps. The page makes the RFP
post's request on the server and, with the tabs, the activity and (when
Discussion opens) the comments in the browser; `references/wiring.md` lists
them for your report. If you add another, `AGENTS.md` requires calling it
out.

### 8. Check it

Run the dev server (`./node_modules/.bin/next dev -p <free port>`), then:

```bash
node .agents/skills/rfp-landing-page/scripts/inspect-page.mjs "http://localhost:<port>/<slug>?rfp=<post id>" --out <scratch dir>
```

It photographs the page a screen at a time at 1440×900 and at 390×844 and
says whether the live RFP loaded, whether the bar and a phone's first screen
are right, and how many words and pictures each section has. It then lists
places to look: text above a headline, small print, uppercase labels, links
off the site, every dollar amount, starter leftovers, a phone that scrolls
sideways. Each list says what is fine in it; a booking link, a reference and
a raise's goal are. **Open the pictures and look at every screen**; the
counts only tell you where to look. Then, by hand:

- **With no RFP** (`/<slug>`): the box says "Opening soon" and both buttons
  only say so.
- **With the live RFP** (`?rfp=<post id>`, see `references/wiring.md` for
  reading production safely): "Backed by" with the funder's picture and
  linked name above the headline, the amount, the backers' faces, the
  status, and the bar at the bottom. The apply button opens the
  workspace with the guide beside the chat; the fund button opens the
  contribute panel.
- **The tabs**: each tab's address opens it on its own (`/<slug>/discussion`,
  `/<slug>/proposals`); clicking between them does not reload; the box's
  proposals line opens Proposals; "Join the discussion" opens Discussion
  with its box ready; the activity sits beside the call from tablet up and
  is a tab on a phone; the bar at the bottom clears the activity.
- **Stills**: run the inspector again with `--reduced-motion`. Every picture
  must still make its point as a still, and the hero must not be blank.
- **The hero at three moments** (`?<slug>-t=<seconds>`), and with
  `?<slug>-art=off`: the text still reads.
- **Each picture against its title.** Cover the title: can you tell what the
  picture is of? If not, redraw it more literally.
- **Nothing gross.** Watch the hero move for ten seconds, then move the
  cursor over it. If anything in it swarms, crawls or wriggles, or looks
  like a cluster of holes, change the figure. If the cursor does nothing
  you can see, add what it does.
- **What the hero says.** Say aloud what the object literally shows. If it
  is the neighbouring idea (time running out, on a page about extending it),
  it is the wrong object.
- **Hover each part of the hero**, and tap each on a phone: is it plain what
  you did and what happened, within two seconds?
- **Full size.** Open each hero screenshot at full size, not only a sheet of
  thumbnails: a glass head that looked fine small read as an open skull
  large, and a dial's extra hours were too thin to see.
- **The small pictures**: one idea each, bold, moving, and no hands.
- **A phone**: the bar and tabs sit above the figure, the figure above the
  headline, nothing overlaps, the row swipes, the tab row scrolls to the
  open tab, the bottom bar's three buttons fit.
- `npm run lint` and `npm run type-check`.

Things that will mislead you:

- A hidden or background browser pane throttles animation to about one frame
  a second and serves stale screenshots. If a figure looks frozen, use the
  inspector (its own browser) or the hold switch before debugging the code.
- The first request after a change compiles; a blank screenshot a few
  seconds in is usually that.
- Editing `next.config.js` or `landings.json` needs a server restart.
- The production API refuses requests when asked too often, and the page
  then says "Opening soon" as if it had no RFP. The inspector's first line
  says "NOT LOADED"; wait and run it again.
- `next dev` can rewrite `AGENTS.md` when it starts (a block between
  `BEGIN` and `END` markers). Restore the file before you commit.
- After moving `page.tsx` into `[[...tab]]/`, a running server answers 404
  until it restarts, and `npm run type-check` fails inside `.next/dev/types`
  until that folder is deleted. If an edit to the kit does not show after a
  restart either, stop the server, delete `.next` and start again.
- In a fresh git worktree, copy the repo's `.npmrc` in before `npm ci`, use
  npm 11, and start the server with `./node_modules/.bin/next dev`.

### 9. Report

Reviewers read this instead of the code, then open the page. Keep to this
shape, with one sentence for each component you built:

```
Preview: <url>, with a desktop and a phone screenshot of the hero
Needs your decision: <tax line unconfirmed, post id, anything you assumed>
Look: <ground, the two faces, what the accent means>, in one line
What is on the page, top to bottom:
- Hero figure: <what it is and what it does>. Considered instead: <a>, <b>.
  Options to choose from: <none | their letters and names, at /<slug>/heroes>
- <Section>: <one sentence>
- The list: <n> items, each with its own picture: <one sentence>
- How to apply and the timeline: <one sentence each>
Left off the page from the call: <nothing | each thing, and who agreed>
Where the page leaves the format: <nowhere | what, and why, in a sentence>
Network requests: none added | <endpoint, where, why>
Checked: lint, type-check, inspector flags (<none | which and why they stay>)
Before launch: <the checklist items still open>
```

## Launch checklist

- [ ] The funder has read the page's words against their call.
- [ ] On a page that states figures, each one has been checked against its
      source, and `content.ts` says when.
- [ ] The tax line is confirmed for this pool, or removed (`TAX_LINE` in
      `data/rfp.ts`).
- [ ] The branch is on current `main`. How a post's grant is read has
      changed before, and a stale branch loads no live RFP.
- [ ] `productionPostId` is set in `components/RfpLanding/landings.json`.
      The sitemap then lists the page and drops the RFP's own URL.
- [ ] `robots` is removed from `layout.tsx`: no `noindex` at launch.
- [ ] A share image at `public/<slug>/og.jpg` (1200×630), passed as `image`
      in `layout.tsx`. Make it with
      `node .agents/skills/rfp-landing-page/scripts/share-image.mjs "http://localhost:<port>/<slug>"`:
      it keeps the logo, the headline and the figure, and hides the box, the
      paragraph and the bar, so no amount or status is in it. Open it at full
      size; `--t <seconds>` holds the figure at a better moment, `--hide <css>`
      hides anything left over. Then
      `node .agents/skills/rfp-landing-page/scripts/check-share-images.mjs`
      passes.
- [ ] On a production build, `/rfp/<id>/<slug>` redirects to the page,
      `/rfp/<id>/<slug>/conversation` to its Discussion tab, and
      `?view=rfp` still opens the original.
- [ ] Those who may edit the RFP see their tools in the bar's "More" menu.
- [ ] The apply button reaches the workspace with the guide beside the chat,
      and the guide names the document as the call does.
- [ ] The amount, the funder and the status on the page match the RFP.
- [ ] One hero is chosen: it is `DEFAULT_HERO`, and the other options,
      `heroes/`, `HeroSwitcher`, `ScaledFrame` and the `?hero=` switch in
      `[[...tab]]/page.tsx` are deleted.
- [ ] A row for the page is added to the table at the top of this file.

## Keeping this skill true

The starter in `assets/page` is the format in code. When a review changes
the format on a real page (a section gains or loses something, a rule is
added), make the same change in the starter and in `references/`, so the
next page starts from where the last one ended. `new-page.mjs` (once plain,
once with `--raise`) followed by `npm run type-check` shows whether the
starter still fits the kit; the inspector run on the untouched result should
report nothing but "STILL THE STARTER".
