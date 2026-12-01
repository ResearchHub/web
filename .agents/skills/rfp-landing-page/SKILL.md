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

## The pages that exist

| Route            | Look                                                                                                                  | Hero figure                                                      | Where it leaves the format                                                                                                                                     |
| ---------------- | --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/knots`         | A thermal camera at night: near-black, a cool-to-warm ramp where warm means released. Cormorant, DM Mono. Prefix `k`. | WebGL: a thermal image of a back whose cold knots flood warm     | Nowhere. It is the format.                                                                                                                                     |
| `/consciousness` | A risograph poster: warm paper, ResearchHub blue, pink. Bricolage Grotesque (and Fraunces). Prefix `o`.               | Canvas: a microtubule, with moments of experience rising from it | It raises money toward a goal (see "A page that raises toward a goal" in `references/layout.md`). It still has captions under its figures: older, do not copy. |
| `/audit`         | A marked-up proof: cream paper, red pencil, blue check. Newsreader, IBM Plex Mono. Prefix `a`.                        | three.js: stacks of papers, some flagged red                     | Also a raise. It still has a numbered label over each section and footnoted small print: older, do not copy.                                                   |

Run all three and look at them on a desktop and a phone before designing a
fourth. `/knots` is the one that went through the most review; where the
three differ, follow it. `/consciousness` is the model for the plain
sections (FAQs, About ResearchHub). Add a row here when a page launches.

Do not start from a copy of one of them. Start from the starter (step 2):
it is the same structure with nothing of another page's subject left in it.

## The format, top to bottom

```
HERO, one screen                 ← logo                     How to apply ↓  (⋯)
  Headline, eight words or fewer                    ┌───────────────────┐
  One paragraph, two or three sentences             │    THE FIGURE     │
  ┌──────────────────────────────────┐              │  animated; it     │
  │ $150,000 raised                  │              │  does what the    │
  │ (logo) Funded by <funder>        │              │  subject does     │
  │ [ Apply → ]  [ + Fund ]          │              └───────────────────┘
  │ ✓ Tax deductible on qualifying…  │         (phones: figure on top, text below)
  └──────────────────────────────────┘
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
A BAR pinned to the bottom once the hero's buttons scroll away:
  faces or the funder's logo · amount raised · Open · How to apply · both buttons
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
       `/knots` does.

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
`components/RfpLanding/landings.json`. **Restart the dev server afterwards:**
the registry is read when the server starts. With `--raise` the box, the
buttons and the bar take the raise's form, and "Talk to us" is added.

What is left is exactly the work that makes the page: its words, its look,
its hero figure and its pictures. `grep -rn "TODO\|STARTER" app/<slug>`
lists the places (two `TODO(launch)` lines stay until launch). Add or remove
sections in `page.tsx` to fit the call; do not rebuild the plumbing.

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
- **A section's headline is its only title.** Nothing above it (no label, no
  number, no status), no subtitle under it or under any item. A lead under a
  headline is optional, is one or two short sentences, and says what the
  headline cannot; one that only describes the section ("They are listed in
  the order…") is cut.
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

Something should already be happening in its first three seconds: that is
all most visitors see, and what every screenshot is taken from. While you
build it, look at it every few minutes:

```bash
node .agents/skills/rfp-landing-page/scripts/inspect-page.mjs "http://localhost:<port>/<slug>" --hero --t 2,6,12 --out <scratch dir>
```

That photographs only the first screen, at 1440, 1024 and 390 wide, with the
figure held at each of those seconds. The 1024 picture is where text and
figure have the least room.

Build one. In your report, name it and the two other ideas you considered in
a line each, so the reviewer can ask for another without a round of mockups.

### 6. Draw a picture for every item, in `components/Pictures.tsx`

Every idea in the row, every item in the list and every step of the timeline
gets its own small animated picture: inline SVG, drawn complete, with one
slow loop on the part the item is about. Draw the real thing the item names
(people, an animal, a hand, a microscope, a vessel); several abstract
pictures on `/knots` were sent back to be redrawn as scenes. No picture
carries a caption, and no two items share one. Method, sizes and the loop
classes are in `references/graphics.md`.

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
for previewing a live RFP, and the launch steps. The page must make no
network request beyond the one the RFP's own page makes; if you add one,
`AGENTS.md` requires calling it out.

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
  reading production safely): the amount, the funder's logo and linked name,
  the status, and the bar at the bottom. The apply button opens the
  workspace with the guide beside the chat; the fund button opens the
  contribute panel.
- **Stills**: run the inspector again with `--reduced-motion`. Every picture
  must still make its point as a still, and the hero must not be blank.
- **The hero at three moments** (`?<slug>-t=<seconds>`), and with
  `?<slug>-art=off`: the text still reads.
- **Each picture against its title.** Cover the title: can you tell what the
  picture is of? If not, redraw it more literally.
- **A phone**: the figure sits above the headline, nothing overlaps, the row
  swipes, the bar's two buttons fit.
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
- [ ] A share image at `public/<slug>/og.jpg` (1200×630), a screenshot of
      the hero with the box, the paragraph and the bar hidden, passed as
      `image` in `layout.tsx`. No amount or status in it: they change and
      the image does not.
- [ ] On a production build, `/rfp/<id>/<slug>` redirects to the page and
      `?view=rfp` still opens the original.
- [ ] Those who may edit the RFP see the "More" menu in the hero.
- [ ] The apply button reaches the workspace with the guide beside the chat,
      and the guide names the document as the call does.
- [ ] The amount, the funder and the status on the page match the RFP.
- [ ] A row for the page is added to the table at the top of this file.

## Keeping this skill true

The starter in `assets/page` is the format in code. When a review changes
the format on a real page (a section gains or loses something, a rule is
added), make the same change in the starter and in `references/`, so the
next page starts from where the last one ended. `new-page.mjs` (once plain,
once with `--raise`) followed by `npm run type-check` shows whether the
starter still fits the kit; the inspector run on the untouched result should
report nothing but "STILL THE STARTER".
