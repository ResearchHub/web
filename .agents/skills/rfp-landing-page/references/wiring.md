# Wiring to the live RFP

The page shows a live RFP and starts two real flows. Almost all of that is
shared code in `components/RfpLanding` (the kit), and the starter already
calls it. This file says what is wired, what is left for you, and how to see
it working against a real RFP.

Contents: the files · the kit · what the page reads · the two actions · the
workspace guide · registering the page · metadata and analytics · network
requests · seeing a live RFP locally · the older pages.

## The files (`app/<slug>/`, written by `new-page.mjs`)

```
layout.tsx            fonts, metadata, robots, the shell
[[...tab]]/page.tsx   loads the RFP on the server, assembles the sections and, with the RFP loaded,
                      the tabs (RfpTabs), wrapped in LiveRfpActions; each tab's title for sharing
<slug>.css            the identity and every animation, scoped under .<slug>
data/rfp.ts           which post, the page's view of it, the tabs (TABS), the tax line, a raise's goal,
                      the booking link
data/content.ts       every word of the page's own, the contribute panel's words, the workspace guide
art/scene.ts          the runner that plays the hero's figure
art/hero.ts           the hero's figure
art/heroes.ts         which figures the hero may show: the page's own, and any offered for review
heroes/page.tsx       review: every hero option side by side (/<slug>/heroes)
heroes/[hero]/page.tsx  review: one option alone
components/
  <Slug>Shell.tsx     <main class="<slug>"> and the buttons' state before the RFP loads
  Hero.tsx            the hero's layout, with its own header or under the tabs (underTabs)
  BackedBy.tsx        the funder, above the headline
  HeroArt.tsx         loads and starts the figure, and sets any label it asks for
  HeroSwitcher.tsx    review: the options, on the page with ?hero=<id>
  ScaledFrame.tsx     review: a page shown small, for the options' sheet
  HeroCard.tsx        the box: amount raised (or a raise's goal and track), who is in so far
                      (HeroPeople), buttons, tax line
  Faces.tsx           the backers' faces, or the funder's logo
  Track.tsx           a raise's two-part progress track
  Actions.tsx         the apply, fund and discuss buttons, the apply link, "How to apply"
  ActionDock.tsx      the bar pinned at the bottom (useActionDock)
  AdminMenu.tsx       "More", for those who may edit the RFP
  Parts.tsx           Wrap, Section, SectionHead, Lead, ON_DARK
  SideScroller.tsx    a row that scrolls sideways
  Ideas.tsx           the row
  Items.tsx           the list
  HowToApply.tsx      the parts, the sheet and the timeline
  Sections.tsx        FAQs, About ResearchHub, References, Footer
  Pictures.tsx        every small picture
```

Sections are server components. Only what needs state or a frame loop is
`'use client'`: the shell, the buttons, the bar, the menu, the scroller and
the hero's canvas. Follow `AGENTS.md` for the rest (`cn()`, `@/` imports,
lucide for control icons, Tailwind's `mobile` 480, `tablet` 768,
`content-md` 1350 and `content-lg` 1440 breakpoints).

## The kit (`components/RfpLanding`), which you do not copy or change

- `landings.json`: the registry. One entry per page: `slug`, `envVar`,
  `productionPostId`, and `discussion` (the Discussion tab's segment) on a
  page with tabs.
- `liveRfp.ts`: `landingRfpPostId(slug, preview)` picks the post for this
  environment; `loadLiveRfp(postId)` loads it (one `PostService.get`, on the
  server, null on any failure); `liveRfpView(work)` turns it into what a
  page shows; `statusLabel`, `formatUsd`, `formatUsdShort`, `formatDate`;
  `liveLandings()` for the sitemap.
- `LiveRfpActions.tsx`: `PendingRfpActions` (both buttons only say the call
  opens soon), `LiveRfpActions` (the real flows) and `useRfpActions()` for a
  page's own buttons.
- `RfpProposals.tsx`: `RfpProposalsSection` (the Proposals tab, `asTab`)
  and `HeroPeople`, the box's line of backers and applicants.
- `tabs/`: the tabs. `tabs.ts` (the config, `DISCUSSION_TAB`, addresses,
  `HERO_CTA_ATTR`; plain, so server pages read it), `RfpTabs.tsx` (the
  tabs, the docked activity and the bar's place), `RfpTabsBar.tsx` (back,
  logo, the RFP's menu), `theme.ts` (a page's colours as `--rt-*`),
  `metadata.ts` (`rfpTabMetadata` for `generateMetadata`), `useActionDock.ts`
  (when the bar at the bottom shows, and where it sits beside the
  activity), `RfpTabsContext.ts` (`useOptionalRfpTabs`, for a Discuss
  button), `activity/` and `discussion/`.
- `useOnScreen.ts`: whether an element is on screen.
- `useSideScroll.ts`: which edges of a sideways row have more to see, and a
  step for its arrow buttons.

Also reused as they are: `BackButton` (`app/consciousness/components`),
`Sequence` (`app/consciousness/components/Motion`), `TRACK_RECORD`
(`app/giving/lib/trackRecord`), `Logo`, `Avatar`, `AuthorTooltip`,
`BaseMenu`.

## What the page reads from the RFP

`rfpView(work)` returns a `LiveRfpView`. Everything about money, people and
status on the page comes from it, so an edit to the RFP on ResearchHub shows
on the page with no change to the code.

| Field                                     | What it is                                                              | Shown in                    |
| ----------------------------------------- | ----------------------------------------------------------------------- | --------------------------- |
| `totalUsd`                                | The funder's amount plus what others have added (`getGrantBadgeAmount`) | The box, the bar            |
| `funder.name`, `.logoUrl`, `.profileHref` | The grant's organization, its author's picture and profile              | Above the headline, the bar |
| `backers`, `backerCount`                  | Who has added to the pool                                               | The box's faces, the bar    |
| `amountUsd`                               | What the funder itself put up                                           | Whether "Backed by" shows   |
| `proposalCount`                           | Applications received                                                   | The box                     |
| `status`, `deadline`                      | `OPEN`, `PENDING` or `CLOSED`; the end date                             | The box, the bar            |
| `rfpHref`                                 | The RFP's own page, with `?view=rfp`                                    | The footer, the "More" menu |
| `editing`                                 | The RFP's note and who may edit it                                      | The "More" menu             |
| `grantId`                                 | Null when no RFP is loaded                                              | "Opening soon" states       |

Never type an amount, a funder's name, a count or a status into the page or
its words. A share image carries no amount for the same reason.

A grant often carries a far-off end date even when the call has no deadline.
`callStatus` in `data/rfp.ts` shows "Open" and hides it; for a call with a
real deadline, use `statusLabel(rfp)`. FAQ answers are plain strings; one
that must quote the live deadline takes `rfp` as a prop in `Faq` and formats
the date there.

`data/rfp.ts` imports nothing from `data/content.ts`, so the words may quote
a term from it (a raise's date in a FAQ answer) without a cycle.

## The two actions

Buttons call `useRfpActions()`; the provider above them decides what
happens.

- **Before an RFP is loaded** (`PendingRfpActions`, in the shell): each
  button shows a toast that the call opens soon. The apply button's words
  are `APPLY_SOON` in `content.ts`, so they name the document as the call
  does ("Letters open soon.").
- **Apply** (`submitProposal`): logs `rfp_submit_proposal_clicked`, hands the
  RFP and the page's guide to the AI workspace (`handOffRfp`) and opens it.
  A pending or closed RFP says so in a toast instead.
- **Fund** (`addToPool`): logs `rfp_fund_clicked` and opens the contribute
  panel on the grant's funding pool, with the page's words (`FUND_PANEL`:
  the panel's title, the thank-you, and the tax line when there is one). The
  page refreshes when a contribution lands, so the amount updates.

**The tax line** (`TAX_LINE` in `data/rfp.ts`) is a claim about this RFP's
pool: "Tax deductible on qualifying contributions". It shows at the foot of
the box and in the contribute panel. Keep it only when ResearchHub has said
this pool qualifies; note in the file who confirmed it and when; set it to
`null` otherwise and both places drop it.

**The "More" menu** (`AdminMenu`) shows only to the RFP's authors, its
grant's contacts, hub editors and moderators: "Edit" opens the RFP's
document in the workspace, "Open the RFP page" goes to the original. It is
needed because the RFP's own page, where that menu normally lives, redirects
to the landing page.

## The workspace guide

`PROPOSAL_GUIDE` in `data/content.ts` (`RfpGuide`,
`components/AIMode/rfpGuide.ts`) is what an applicant sees beside the chat
after pressing the apply button:

- `summary`: one or two sentences on what the call is after
  (`GUIDE_SUMMARY`);
- `include`: the parts of an application, the same ones "How to apply"
  lists (the starter builds it from `APPLY_PARTS`);
- `length`: mid-sentence, "about 2 pages" or "1 page or less";
- `documentName`: what the call calls the document, when it is not
  "proposal". The workspace then says "New letter of intent" and so on;
- `fundingLabel`: what the call offers, where the grant's own amount would
  mislead (`GUIDE_FUNDING_LABEL`). A raise's grant holds a token amount, so
  set it to the award size or the goal ("$50k–$250k awards");
- `starter`: what the composer opens with, with `[brackets]` for the
  applicant to fill;
- `pageHref`: `/<slug>`.

Keep it in step with the RFP post's own text, which is what the assistant
reads when it helps draft.

## Registering the page

`new-page.mjs` adds `{ "slug", "envVar": "<SLUG>_RFP_POST_ID",
"productionPostId": null }` to `landings.json`. From that one entry:

- `data/rfp.ts` picks the post: `productionPostId` on production deploys,
  the env variable anywhere else, and `?rfp=<post id>` to preview any post
  outside production;
- `next.config.js` redirects the RFP's own page, `/rfp/<id>/<slug>`, to the
  landing page (`?view=rfp` still opens the original), and its comments,
  `/rfp/<id>/<slug>/conversation`, to the Discussion tab;
- `app/sitemap.ts` lists the landing page and its Discussion tab, and
  leaves the RFP's own URL out.

At launch, set `productionPostId` to the live post's id. Both the registry
and `next.config.js` are read when the server starts: restart the dev server
after changing either.

## Metadata and analytics

- `layout.tsx`: `buildOpenGraphMetadata({ title, description, url, image })`
  with the hero's headline and paragraph; `title.default` is "<the call's
  name>: request for proposals"; `robots: { index: false, follow: false }`
  until launch, removed then.
- Analytics: `page="<slug>"` on `LiveRfpActions` names the page in
  `rfp_submit_proposal_clicked` and `rfp_fund_clicked`; the "How to apply"
  link logs `rfp_how_to_apply_clicked` with `{ page, placement }`. Add no
  new event names.

## Network requests

The call itself makes one request, on the server: the `PostService.get` the
RFP's own page already makes. The amount, funder, backers, counts, status
and the proposals all come from that one response.

The tabs add two, both reads the RFP's own page makes too:

- `GET /api/activity_feed/?grant_id=<grant>&scope=grants&page_size=100`,
  once per visit, in the browser, for the docked activity, the Activity tab
  and the Discussion tab's faces;
- `GET /api/researchhubpost/<id>/comments/`, when the Discussion tab first
  opens (and `create_rh_comment` when someone posts).

Keep it to these. If a section seems to need more data, first see whether
the post's response already holds it. If it does not,
`AGENTS.md` asks you to prefer extending the endpoint over a second request,
and to call out any added request in your report: which endpoint, where it
fires, and why the data could not come from the existing response.

## Seeing a live RFP locally

Three states to look at:

1. **No RFP**: `/<slug>` with no env variable, or `/<slug>?rfp=0` where one
   is set. The box says "Opening soon".
2. **An RFP from the API your dev server points at**: `/<slug>?rfp=<post id>`,
   or `<SLUG>_RFP_POST_ID=<post id>` in the server's environment.
3. **The production RFP**, through a local read-only bridge: a small Node
   proxy that forwards only GET, HEAD and OPTIONS to
   `https://api.researchhub.com`, drops cookies and authorization headers,
   and answers CORS for your dev server's origin. Start the dev server with
   `NEXT_PUBLIC_API_URL` pointing at the proxy and the env variable set to
   the production post id. Nothing can be written through it, and
   production only ever sees a signed-out reader. Keep the proxy in
   `.claude/` (gitignored, not committed); if another worktree has
   `.claude/api-proxy-prod-readonly.mjs`, copy it and change its two ports.

The production API refuses requests when it is asked too often. The page
then renders "Opening soon" as if there were no RFP, with nothing in the
console. The inspector's first line says whether the live RFP loaded; if it
says not, wait and run it again.

Signed-in behaviour (the "More" menu, a real contribution, the workspace
hand-off) cannot be exercised through the read-only bridge. Check that the
apply button navigates to the workspace and the fund button opens the panel;
leave real submissions to staging.

Then the redirects: with the env variable set, `/rfp/<post id>/<any-slug>`
goes to `/<slug>`, `/rfp/<post id>/<any-slug>/conversation` to
`/<slug>/discussion`, and adding `?view=rfp` opens the original.

And the tabs: `/<slug>/discussion` and `/<slug>/proposals` open on their
own, with their own titles; clicking between tabs does not reload; an
unknown tab (`/<slug>/nope`) is a 404.

## The older pages

`/consciousness` and `/audit` were built before the kit. Each carries its
own copy of this logic in `data/rfp.ts` and `*RfpActions.tsx`, its own
`rfp.config.json`, and its own redirect in `next.config.js`. /audit uses the
shared tabs; /consciousness, where they were first built, still has its own
copy of them (`RfpTabs.tsx`, `TabLinks.tsx`, `activity/` and `theories/` in
`app/consciousness/components`). Leave them unless asked
to migrate them, and do not model a new page on their files.
