---
name: rfp-landing-page
description: Build a bespoke, graphically driven landing page for one ResearchHub RFP (like /consciousness, /audit and /knots) from the funder's call text. Use when asked to make, design or "do another" RFP landing page, campaign page or funder page for a request for proposals.
---

# RFP landing page

A landing page stands in for one RFP's ordinary page. It makes the funder's
point to a stranger in a few seconds, in pictures more than words, and ends
in one action. Each page has a visual identity of its own, drawn from its
subject, on plumbing that is shared.

Three exist. Run them before designing a fourth:

| Route            | Mode  | Identity                                                                                 | Hero                                                                              |
| ---------------- | ----- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `/consciousness` | Raise | Risograph poster: warm paper, ResearchHub blue and fluorescent pink, Bricolage Grotesque | Text left, canvas figure right, pool card                                         |
| `/audit`         | Raise | Marked-up proof: cream paper, red pencil, blue check, Newsreader and IBM Plex Mono       | Text left, three.js paper stacks right, pool card                                 |
| `/knots`         | Call  | Thermal camera at night: near-black, a cool-to-warm ramp, Cormorant and DM Mono          | Text left, a thermal image of a back at right whose cold spots answer the pointer |

`/knots` (`app/knots`) is the template to copy from: it is the smallest and
the only one built on the shared kit. Add a row here when you add a page.

## What you need before starting

1. **The call's full text.** Pasted, or the RFP post on ResearchHub.
2. **The funder's own material.** Their site, paper, data. Read all of it,
   including pages it links to: the best figure on `/knots` came from a table
   two links deep on the funder's site.
3. **A route slug**, one short word (`knots`).
4. **The mode.** _Raise_: the page collects money into the RFP's pool toward
   a goal (two buttons, fund first). _Call_: one funder pays, the page asks
   for proposals (one button). If the call's text does not ask for
   contributions, it is a Call. A Call whose RFP also has a funding pool
   shows it: `/knots` has a box in the hero with what has been raised (the
   funder's amount plus the pool, `totalUsd`), the funder's logo and a link
   to their profile, the apply button first and a fund button second.
5. **The RFP's post id on production**, if it exists yet. A submitted RFP
   that is not live has none; build with `null` and set it at launch.

Ask the user only for what you cannot find. Do not ask them to choose the
design: pick one and show it.

## How to work

### 1. Find the point

Write one sentence a stranger should leave with, in the funder's terms, and
the one thing the page asks them to do. For `/knots`: "Some knots let go in
seconds and no one has recorded that moment; write a one-page letter saying
what you would measure."

Then list what the call says, sorted into: the open question, why it is
open, what would settle it, what is asked of an applicant, how responses are
judged, what happens next, who may apply, the terms, and any cautions.
Anything that fits none of these goes in the FAQ or is left to the full
call on ResearchHub.

### 2. Write the words first: `data/content.ts`

Every word and figure on the page lives in one typed file, before any
component exists. Rules:

- **Add nothing.** The page shortens the call; it does not improve on it. No
  claims, numbers, examples or benefits the funder did not write.
- **Keep the funder's hedges.** "As far as is known", "might", "it is hoped"
  stay. A shorter sentence must not be a stronger one.
- **Keep the reader on the page.** Do not link to the funder's own site,
  paper or repository. Whatever a reader would have followed a link for goes
  on the page itself, shortened, behind a disclosure when it is long (on
  `/knots` each study card opens what it would do, show and need). The only
  way out is the link to the call in full, which goes to the RFP's own page
  on ResearchHub; on `/knots` it is the words "request for proposals" in the
  footer, and the hero's top-right link is "How to apply", which scrolls to
  that section.
  References to other people's published work keep their links.
- **Write so a general reader can follow.** Use a plain name ("A pinched
  blood vessel", not "perforators"). In a figure, name every part in plain
  words, and prefer a sentence about what would happen to a chart a reader
  has to decode. An everyday likeness helps ("like a kinked garden hose");
  have the funder check it.
- **Keep cautions whole and visible.** Safety text and help lines for
  readers are never collapsed, animated away or put only in the FAQ.
  Conditions on applicants (ethics review, care of participants) stay on the
  page; the FAQ is the least they get.
- **Leaving part of a call out is ResearchHub's decision, not the page's.**
  Do it only when asked, say in `content.ts` what was left out, and tell the
  requester that the page and the RFP post now differ. `/knots` leaves out
  the call's second question (runaway release) and its two studies.
- **Budget.** Headline 10 words or fewer. A section lead is optional: leave
  it out when the headline and the figure already say it, and keep it to one
  or two sentences when it stays. A card or list item: a title and one
  sentence. If a section needs more, it needs a figure instead.
- **Say what to do.** The parts of an application are actions ("Describe
  your study", "Introduce your team"), not topics ("What you would do").
- **Call it what the call calls it.** If the call asks for a letter of
  intent, every button, heading and FAQ says so, and the guide carries
  `documentName: 'letter of intent'` so the workspace does too. The last
  section before the questions is "How to apply".
- **A tax line is a claim about one pool.** Show "Tax deductible on
  qualifying contributions" only where ResearchHub has said that pool's
  contributions qualify, and say so in the page's `data/rfp.ts`.
- **Cut small print.** No subtitle under each item's title, no "known as" or
  provenance line under each card, no footnote under each figure, no strip
  of terms under the hero. A fact a reader needs goes in the section it
  belongs to or in the FAQ, once.
- **No numbered `SOURCES` unless the page cites figures.** Then every figure
  carries a source, checked against it, with the date checked.
- State at the top of the file what it was written from and when.

Also write `PROPOSAL_GUIDE` (`RfpGuide` in `components/AIMode/rfpGuide.ts`):
what a response should cover. The apply button hands it to the AI workspace,
which shows it beside the chat. Keep it in step with the RFP post's own
text, which is what the assistant reads.

### 3. Choose the identity

Ask what an instrument, document or artefact from this field looks like, and
make the page that. A literature audit is a marked-up proof. A question
about blood returning to tissue is a thermal camera. Do not start from "a
nice landing page".

It must differ from every row in the table above on all of these:

- **Ground**: light or dark, and its hue.
- **Type**: a display face and a label face not used by another page, from
  `next/font/google`. Body text and controls stay in Geist.
- **Accent logic**: what colour _means_ on this page. On `/knots` heat means
  released, acted on or open, and appears nowhere else. Decide the meaning
  and use the accent only for it.
- **Hero composition and medium**: where the text sits, and what the figure
  is made of.
- **A page-length device**, if it earns its place: one thing that runs the
  whole page (`/audit`'s red margin rule). `/knots` had a thread down the
  margin with a number and a small label over each section; all of it was
  cut. A section's headline is its only title: no eyebrow label, no number.

Write the identity as CSS variables at the top of `<slug>.css`, all scoped
under one class (`.knots`, prefix `--k-`, classes `k-*`). Pick a two-letter
prefix no other page uses.

### 4. Plan one figure per section

A figure earns its place by carrying a claim the text would need a paragraph
for. Before drawing, write the claim. `/knots`:

| Section            | Claim the figure carries                             | Form                                                                                            |
| ------------------ | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Hero               | Knots hold, then let go, and warmth follows          | A back as a thermal camera shows it; cold spots flood warm on their own and under the pointer   |
| Seven explanations | Each idea expects something different at a release   | One row to scroll sideways: a numeral, a flat icon, a plain name and two short lines each       |
| The studies        | Eleven ideas, in the order they build on one another | One list, sides alternating: each idea's looping picture beside its detail, all on the page     |
| How to apply       | One page, four parts                                 | A sheet that writes itself                                                                      |
| Decisions          | What happens after a letter is posted, and when      | A timeline: a track that warms from the first step to the last, across the page on wide screens |

A hero figure that responds to the visitor, and does what the subject does,
is worth more than any amount of decoration.

**Offer the hero as options before building the rest.** The hero decides the
page, and a described idea is not enough to choose from. Build three to five
candidates that differ in kind (on `/knots`: an abstract field, a body, the
tool, the data, a figure of speech), not five variations of one, and show
them side by side: a `/<slug>/heroes` page that frames each live at desktop
and phone size, `/<slug>/heroes/<id>` for one alone, and
`/<slug>?design=1&hero=<id>` to put one on the page with a switcher.
`/knots` did this and has since deleted it, as below; its review pieces are
in git at `0eb8ba68` (`git show 0eb8ba68:app/knots/art/heroes.ts`): under
`app/knots`, `art/heroes.ts` (the registry: name, idea, trade-off,
composition), `heroes/` (the two routes), `components/HeroSwitcher.tsx` and
`components/ScaledFrame.tsx`. `art/scene.ts` is still on the page (`play`
runs any scene: sizing, pointer, pausing, stills and held moments). Say what
each option costs as well as what it gets across. Once one is chosen, delete
the others, the registry's choice and the review routes.

Rules for every figure:

- **The server draws a finished still.** SVG figures render their first
  frame on the server; canvas figures fade in over the page ground. The page
  reads fully with no script.
- **Reduced motion gets a still**, chosen to show the claim (not frame
  zero by default). Honour `prefers-reduced-motion` and a `?<slug>-motion=reduce`
  switch.
- **Loops are slow and pause off screen** (`IntersectionObserver`), and when
  the tab is hidden. Clamp the frame step so a throttled tab does not jump.
- **No text inside an SVG that scales.** Put labels in HTML over it, placed
  by percentage of the drawing's own box, so they stay 9.5px or larger on a
  phone.
- **Say what it is.** `role="img"` with a `<title>` or `aria-label` that
  describes the picture. Do not caption each figure as schematic; `/knots`
  carries no such note at all (a closing one was cut as unnecessary). Never
  draw invented data as if it were measured.
- **Heavy scripts load late.** `import()` the hero's art module in an effect
  (`HeroArt.tsx`); cap device pixel ratio at 2; catch failure and leave the
  plain ground.
- **Add a hold switch for anything time-driven**: `?<slug>-t=<seconds>` pins
  the figure at that moment. You need it to check frames, and reviewers use
  it.

### 5. Build

```
app/<slug>/
  layout.tsx          fonts, metadata, robots, <Shell>
  page.tsx            loads the RFP, assembles sections, wraps in LiveRfpActions
  <slug>.css          the identity and every animation, scoped under .<slug>
  data/rfp.ts         rfpPostId (registry) and the page's RfpView
  data/content.ts     every word
  art/                the hero's drawing code (no React)
  components/
    <Slug>Shell.tsx   <main class="<slug>"> + PendingRfpActions
    Hero.tsx, HeroArt.tsx
    Actions.tsx       the page's buttons, in its own style
    ActionDock.tsx    the same action, pinned once the hero's buttons scroll away
    Parts.tsx         Wrap, Section, SectionHead, Lead
    Sections.tsx      server components, one per section
    <Figure>.tsx      one client component per interactive figure
```

Shared plumbing, in `components/RfpLanding`. Do not copy it into the page:

- `landings.json`: the registry. One entry per page: `slug`, `envVar`,
  `productionPostId`. `next.config.js` reads it to redirect the RFP's own
  page (`/rfp/<id>/<slug>`) to the landing page; `?view=rfp` still opens the
  original.
- `liveRfp.ts`: `landingRfpPostId(slug, preview)`, `loadLiveRfp(postId)`,
  `liveRfpView(work)` (status, deadline, proposal count, the funder's name
  and logo, amount, pool and backers), `statusLabel`, `formatUsd`,
  `formatUsdShort`, `formatDate`, and `liveLandings()`, which the sitemap
  reads.
- `LiveRfpActions.tsx`: `PendingRfpActions` (both actions only say "opens
  soon"; mount it in the shell), `LiveRfpActions` (the real flows, given the
  grant, the guide and, on a page with a fund button, the contribute
  panel's copy as `fund`: plain strings, since a server page passes them,
  with `{amount}` in the success title and an optional tax line), and
  `useRfpActions()` for the page's buttons.
- `useOnScreen.ts`: for the dock.
- `useSideScroll.ts`: for a row that scrolls sideways: which edges have more
  to see, and a step for arrow buttons. The page styles the row itself
  (`SideScroller` on `/knots`).

Also reused: `BackButton` from `app/consciousness/components/BackButton`
(set `--o-text` and `--o-text-rgb` on its wrapper), `Sequence` from
`app/consciousness/components/Motion` (plays a one-shot CSS sequence when its
box scrolls in: style `[data-seq='armed']` and `[data-seq='run']`),
`TRACK_RECORD` from `app/giving/lib/trackRecord` for "About ResearchHub"
(always shown with its `asOf` date), and `Logo` (`variant="white"` on a dark
ground).

`/consciousness` and `/audit` predate the kit and carry their own copies in
`data/rfp.ts` and `*RfpActions.tsx`. Leave them unless asked to migrate.

Page order that has worked: hero, the open question, why it is open or what
would settle it, what is asked, how it is judged and what happens next,
cautions, FAQ, About ResearchHub, references, footer, with the dock outside
the flow. A Raise page puts the pool card (raised, goal, backers, phases) in
the hero and adds "Talk to us" (`TALK_TO_TEAM` in `app/audit/data/rfp.ts`).

Conventions that matter here:

- Sections are server components. Only a figure that needs state or a frame
  loop is `'use client'`.
- The hero's buttons carry `data-<slug>-hero-cta`; the dock watches for it.
- Scroll reveals are CSS only (`animation-timeline: view()` behind
  `@supports` and `prefers-reduced-motion: no-preference`), so nothing is
  hidden where they are unsupported.
- The FAQ is `<details>`; "How to apply" is its first entry, with an id that
  a quiet link opens and scrolls to.
- Follow `AGENTS.md`: `cn()`, `@/` imports, lucide icons, Tailwind
  breakpoints `mobile` 480, `tablet` 768, `content-md` 1350, `content-lg` 1440.

### 6. Wire it

1. Add the page to `components/RfpLanding/landings.json`.
2. `layout.tsx` metadata: `buildOpenGraphMetadata({ title, description, url })`,
   a `title.default` ending in "request for proposals", and
   `robots: { index: false, follow: false }` until launch.
3. Analytics: pass `page="<slug>"` to `LiveRfpActions`; log
   `LogEvent.RFP_HOW_TO_APPLY_CLICKED` with `{ page, placement }` from the
   how-to-apply link. No new event names.
4. No new network requests: the page makes the one `PostService.get` the RFP
   page already makes, on the server. If you add any, `AGENTS.md` requires
   calling it out.

### 7. Check it

Run the dev server and look, at 1440×900 and at 375×812:

- `/<slug>`: no RFP. The status reads "Opening soon" and buttons toast.
- The live RFP from production, through a local read-only bridge: a small
  Node proxy that passes only GET requests to the production API and drops
  cookies (`.claude/api-proxy-prod-readonly.mjs`, not committed), with the
  dev server started with `NEXT_PUBLIC_API_URL` pointing at it and the
  page's env variable set to the production post id. Check the funder's
  name, logo and amount, the status, the redirect from `/rfp/<id>/<slug>`,
  and that the apply button opens the workspace with the guide.
- `/<slug>?rfp=<post id>`: a live RFP from the environment the API points at
  (`KNOTS_RFP_POST_ID`-style env var does the same without the parameter).
- `?<slug>-motion=reduce` and `?<slug>-gl=off`: the page still makes its point.
- `?<slug>-t=…` at each beat of every time-driven figure.
- Every tab or control in every interactive figure, by click and by keyboard.
- No horizontal scroll on a phone (`document.documentElement.scrollWidth`).

Things that will mislead you:

- A hidden or background browser pane throttles `requestAnimationFrame` to
  about once a second and serves stale screenshots. If the frame loop looks
  frozen, measure the frame rate before debugging the code, and use the hold
  switches.
- The first request after a change compiles; a blank screenshot a few
  seconds in is usually that.
- Editing `next.config.js` restarts the dev server.
- In a git worktree, copy the repo's `.npmrc` in before `npm install`, and
  start the server with `./node_modules/.bin/next dev -p <port>` if `npx`
  refuses the npm version.

Then `npm run lint` and `npm run type-check`.

### 8. Report

Tell the user the identity in one line, each figure and the claim it carries,
what is still a placeholder, the preview URL, and the launch steps left.

## Launch checklist

- [ ] The funder has read the page's words against their call.
- [ ] The branch is on current `main`: how a post's grant is read has
      changed before (`work.grant`), and a stale branch loads no live RFP.
- [ ] `productionPostId` set in `landings.json`. The sitemap then lists the
      page and leaves the RFP's own URL out by itself (`liveLandings`).
- [ ] `robots` removed from `layout.tsx`.
- [ ] A link-preview image at `public/<slug>/og.jpg` (1200×630), passed as
      `image` to `buildOpenGraphMetadata`: a Playwright screenshot of the
      hero at that size, with the box, dock and paragraph hidden. Keep
      amounts and status out of it: they change, and the image does not.
- [ ] The hero credits the funder with their logo and the amount, both from
      the live RFP. A change of amount is made on the RFP, not in the page.
- [ ] Those who may edit the RFP can still reach "Edit": the RFP's own page
      redirects to the landing page, so the hero carries its "More" menu
      for them (`AdminMenu` on `/knots`).
- [ ] `/rfp/<id>/<slug>` redirects to the page on a production build, and
      `?view=rfp` still opens the original.
- [ ] The apply button reaches the workspace with the guide beside the chat.
