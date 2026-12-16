# The layout, section by section

The page is mostly the same on every RFP. A reader who has seen one knows
where things are on the next, and a reviewer can tell at a glance what is
missing. For each section: what it is for, what goes in it, what stays out.
The starter (`assets/page`, written to `app/<slug>` by `new-page.mjs`)
already builds every one of these; the file named in each heading is where.

Contents: the hero · the setup sections · the list · how to apply · what
happens next · FAQs · About ResearchHub · references · footer · the bar at
the bottom · a page that raises toward a goal · when to break the format.

## The hero (`Hero.tsx`, `BackedBy.tsx`, `HeroCard.tsx`, `HeroArt.tsx`)

**For:** in one screen, what is not known, that money is on the table, and
the two things a visitor can do.

**In it, and nothing else:**

- Top left: the back arrow and the ResearchHub logo (home).
- Top right: "How to apply", which scrolls to that section. Beside it a
  "More" menu that only people who may edit the RFP can see (`AdminMenu`):
  the RFP's own page redirects here, so this is their way to "Edit".
- Above the headline, when the RFP's funder put up money of its own: its
  picture and "Backed by" its name, linked to its author profile
  (`BackedBy.tsx`). The main funder gets this place to itself; a call
  without one has nothing there.
- The headline: eight words or fewer, a question or a call to act, its last
  word or two in the accent.
- One paragraph, two or three short sentences: what is not known, then what
  the call funds.
- The box:
  - the amount raised, large: the funder's amount plus what others have
    added (`totalUsd`, which is `getGrantBadgeAmount`), then "raised";
  - the backers' faces (up to six), with the backer count beside them, when
    there are any;
  - once there are proposals, a line of their own (`ProposalsPreview`): the
    applicants' faces, "2 proposals so far" and the newest title, linking
    down to the proposals section;
  - two buttons: apply first (filled, the accent), fund second (outlined);
  - as a footer, "Tax deductible on qualifying contributions", once that is
    confirmed for this RFP's pool.
- The figure: animated, and the centrepiece. From tablet up the text takes
  the left 58% and the figure stands to the right behind it; on phones the
  figure takes the top 40% of the screen and the text follows under it.
  Scrims in the page's ground keep the text readable over it. A figure
  with no scrim (a flat print) starts under the top bar on phones, not
  behind it: on `/megaliths` the back arrow, the logo and the print's own
  marks sat on top of each other.

**A phone's first screen** holds the figure, the headline, the paragraph and
at least the start of the box's first button. When it does not, the words
are too long: a headline that takes four lines on a phone (more than about
six short words) or a paragraph over 35 words. Cut them. (On a raise, whose box is taller, the amount
and the track are on the first screen and the buttons a short scroll under
them.)

**Stays out:** anything else above the headline (the call's name, "Open", a
category); a caption or credit on the figure (a one- or two-word name on
one of its parts is the exception: see "No words in it" in `graphics.md`); a
hint about how to play with it; a strip of terms under the box (deadline,
length, award size); a second link in the box; share, save or follow
buttons. Each was on a page once and was removed. The terms a strip would
carry are in "How to apply" and the FAQs.

Every figure in the box is the live RFP's. Before the RFP is loaded the box
says "Opening soon" and the buttons only say the call opens soon.

## One to three setup sections (`Ideas.tsx` is the default)

**For:** what a reader needs before the list makes sense: the competing
explanations, the parts of the problem, why it is open. On a raise, whose
first ask is money: what the money makes possible.

**Default: the row.** A headline, then three to seven ideas side by side in
one row that scrolls sideways where it does not fit (arrows on wide screens,
swipe on phones, the row bleeding off the right edge so a cut-off item shows
there is more). Four fit a desktop screen without scrolling, and what is
off-screen is mostly not read: use more than four only when the call itself
counts them (seven explanations). From a longer set of facts, pick the three
or four that carry the case and leave the rest to the FAQs. Each idea is a large numeral, a small animated icon, a plain
name, one or two sentences, and at most one labelled line that every idea
shares ("When it lets go: …"). It is modelled on "Consciousness is an open
problem" on `/consciousness`. Cards are 284px wide on phones and 332 from
tablet up: at 236 and 248 the text was sent back for wrapping too early.

When the ideas are things a stranger has to tell apart at a glance (rival
accounts of how something was made), give each a large picture instead of
the small icon: a tile the card's width over the name, drawn in a box of
200 × 120 in the list's hand, with the numeral moved into the heading
("1. Quarried, carved, moved"). That is `/megaliths`' row.

When the ideas are steps of one argument, they must read as a chain: each
title is a plain statement that its own text proves, and each step follows
from the one before. On the page about trials of off-patent drugs a row was
sent back because a title ("Public money has done it") did not say what its
text went on to describe, and another ("So good leads wait") did not follow
from the step before it. Read the four titles alone, in order: they should
make the case.

Other forms that have worked, when the material calls for them:

- Two or three short statements beside one picture that carries the point
  (`/audit`, "Much of biomedical research does not hold up").
- Three or four outcomes the money would buy, in a grid of four (two across
  on a phone): each a picture on a plate (the list picture's 280 × 124 box),
  a few words and one line. This is a raise's reasons to give.
- Figures. On a page that argues from numbers, the row's large numeral is
  the figure itself ("46%", "$28B": `figure` on an idea), with the plain
  statement under it and its source cited.
- A sideways timeline of the field's history (`/consciousness`). Only with
  sourced dates and faces you have the right to show.

**One section is the rule.** A raise with a case to make has two: the case,
and what the money makes possible. Any other second section is for material
of a different kind that neither the first nor the list can carry, and you
say why in your report. A third is rare. The commonest second section to be cut at review
is one that defines the call's terms (what counts as a case, what the words
mean): that is a FAQ. Every setup section is a headline and pictures; none
is a block of text.

**Stays out:** a lead that repeats the headline; a footnote under the row
("Each idea is summarised…"); a "known as" or "proposed by" line under each
idea; the funder's stance on the ideas (a FAQ). The row's "Swipe to see them
all" on phones stays: it belongs to the control.

## The list (`Items.tsx`)

**For:** what the funder would like to see done. This is the longest section
and the one a scientist reads.

**In it:** a headline; optionally one or two sentences; then one row per
item, picture on one side and text on the other, sides alternating down the
page (on phones the picture first, then the text). Each item has:

- its own animated picture, in a rounded plate;
- its number and a title of eight words or fewer;
- up to two or three sentences;
- up to two labelled lines with a small icon each, the same two labels on
  every item (`/knots`: "Might show", "Likely needs"; `/consciousness`:
  "Would support it", "Would count against it"). The icons are an eye and a
  hand pointing right.

**An item says as much as the call says about it, and no more.** Where the
call gives each item a title and a line, the item is a title, a picture and
a line, and the labelled lines are left out for the whole list. The sizes
are ceilings.

**Where the call states what each award may be, the amounts are in plain
view.** On the page about a drug that delays anesthesia the three ceilings
sat at the end of each item's paragraph and in a FAQ, and it came back:
"the funding and the amounts need to be more front and center. Not like at
the very top, but maybe not in a collapsed manner." Now the list opens with
one card per award, from the smallest to the largest (its name, "Up to US$15,000" in the display face, a
stack of coins, one for every thousand dollars, and when its report is
hoped for), with the fund's ceiling under them, and each item repeats its
own amount under its title (`Awards.tsx`, `AWARDS` in `content.ts`). These
are the call's own figures, so they may be typed; what has been raised
still comes only from the live RFP.

It ends, under a rule, with a centred invitation to propose something not
listed: a short headline ("Or suggest a new study."), one line of text and
the apply button. Nothing else follows it: no note, no second paragraph.

**What the list is when the call lists nothing.** A list needs several of
one kind of thing. If the call names studies, projects or questions, those
are the list. If it names the stages of the work it funds, or the kinds of
proposal it wants, those can be. If it asks one thing, there is no list:
drop the section and let the setup section carry the page.

**Stays out:** groups or sub-headings inside the list (one flat list, in the
funder's order); a tag above an item's title ("Start now"); a kind or type
line under it; a disclosure that hides an item's detail (it is all on the
page); a link out to the funder's own write-up of the item; a lead that
describes the list ("They are listed in the order they build on…").

The list has as many items as the call has. If that is more than about a
dozen, ask whether some should be left out; do not decide it yourself.

## Proposals (`RfpProposalsSection`, from `components/RfpLanding/RfpProposals.tsx`)

**For:** who has answered the call and who is paying for it, in one place,
once a reader has seen what the call is about and before they are told how
to apply.

**In it:** on the left the count as the headline ("2 proposals so far.", in
the page's display face), the newest six (applicant's face, title, name, and
how far a proposal's own fundraise has come), "See all" on the RFP's page
past six, and the apply button. On the right what has been raised, who
funded the call, the fund button, the top backers with what each gave, and
a link to the RFP's page. The hero box's proposals line scrolls here. With
no proposals yet the headline invites the first ("No proposals yet. The
first one sets the bar.").

**Where:** after the list, right before "How to apply".

**Stays out:** an activity feed (it was on /consciousness and was removed:
too long and not about the call). Everything comes from the RFP post the
page already loaded (its grant's applications and pool), so the section
makes no request of its own.

A page built with the skill passes its CSS prefix as `theme`; a page whose
colours are named otherwise passes a map (`PROPOSALS_THEME` in `/knots`,
`/audit`, `/consciousness`). A call with one funder and nothing to add
passes `pool={false}` and shows the list alone, once there is one.

## How to apply (`HowToApply.tsx`)

**For:** exactly what to send. It is the last section before the questions,
and "How to apply" in the hero and in the bar scrolls here.

**In it:** the headline "How to apply."; one or two sentences on what is
asked for and how long it is; the parts of an application as a numbered
list of three to five actions, each a title and one line ("Describe your
study: what you would measure, in whom, and what it might show"); the apply
button; and beside it a graphic. Keep every part the call asks for. Lead
with the applicant's own work where the call's order buries it; otherwise
keep the call's order. The starter's graphic is the application
itself as a sheet of paper that writes itself part by part; replace it if
the subject offers something better, and keep it a picture of the thing
asked for.

Each part is something the applicant writes. How to fill in the platform's
form ("Enter a budget of 0" on a prize call) is not a part: it was removed
from `/lostlight`. If the applicant needs it, it goes in the workspace
guide. The sheet carries the document's name and its parts, and no tag
(a "Before analysis" mark on it was removed too).

**Stays out:** how applications are judged (a FAQ, kept short: a block of
criteria here was called "too intense"); eligibility; a second column of
terms.

## What happens next (`HowToApply.tsx`, the timeline)

**For:** the applicant's path from sending to funded work.

**In it:** a smaller headline, then four steps on a track with a mark and a
small animated picture for each: across the page on wide screens, down it on
phones. Each step is a title of a few words and one or two short sentences.
A light travels the track.

**Stays out:** time labels over the steps ("Day 0", "Week 2"). A step's own
sentence may say how long it takes when the call says so.

## FAQs (`Sections.tsx`)

**For:** the practical questions, and the home of every condition and term
that was kept off the rest of the page.

**In it:** the heading "FAQs" on the left and up to eight one-line questions
on the right, each a `<details>` that opens to one or two sentences. Set as on
`/consciousness`: plain sans questions at 18px, a plus that turns. The first
is "How do I apply?", and where its answer names the apply button those
words do what the button does.

The starter lists the questions most calls answer (who can apply, the
deadline, award size and overhead, how decisions are made, whether your own
idea is welcome). **Keep one only if the call or the requester answers it.**
An answer that says "the call does not say" is a question to delete. Fill
the eight with what a reader of this call would ask: which cases it means,
what care a study must take, what happens to results.

**Stays out:** long answers; questions in a display face; more than about
eight; safety or care conditions shortened until they no longer say what
the call requires (a condition may take a third sentence; nothing else
may).

## The call in detail (`Sections.tsx`, only where the call is long)

**For:** a call whose terms run to pages (who may apply, what each award's
design must have, what is hoped to be published, when and how the money is
paid). Shortening those into a line each loses what an applicant needs: on
the same page, eligibility, the design requirements and the "useful
additions" were missing or squeezed, and the review asked for them back as
"a section similar to FAQ that's collapsible ... an afterthought down
below".

**In it:** built like the FAQs and placed just above them: the heading "The
call in detail" on the left, and on the right one `<details>` per section of
the call, under the call's own heading ("Eligibility and independence",
"Award 1, rodent replication: design"). Each opens to the call's text,
shortened but with nothing dropped: paragraphs, and a bulleted list where
the call has one (`DETAILS` in `content.ts`). The FAQs under it then keep
only the questions it does not answer.

**Stays out:** the amounts (they are in view on the list); anything the
call does not say; an entry open by default.

## About ResearchHub (`Sections.tsx`)

The logo and heading on the left; on the right the one fixed paragraph,
three totals from `TRACK_RECORD` (`app/giving/lib/trackRecord.ts`) with
their "As of" date, and "Read more about ResearchHub". Same words on every
page. No subtitle under the heading.

## References (`Sections.tsx`)

Small, two columns, numbered: only the published work the page's words rest
on. Other people's work keeps its links. The funder's own paper is named and
not linked. With nothing to list, the section does not render. A page that
states figures (a share, a count, a sum) cites each one here and checks it
against the source. Nothing follows the list: no closing note.

## Footer (`Sections.tsx`)

One line: "A request for proposals from <the call's name>, hosted on
ResearchHub." The words "request for proposals" link to the RFP's own page
(`?view=rfp`), which is the one way from the page to the call in full.

## The bar at the bottom (`ActionDock.tsx`)

It appears once the hero's buttons have scrolled away above the top of the
screen, and stays to the end. Buttons that start below a phone's first
screen have not been passed yet, so the bar never sits over the hero's box.

- Wide screens, a floating pill: the backers' faces (up to four), or the
  funder's logo while no one else has given; "$X raised · Open"; "How to
  apply" (from 1024px); then both buttons, the filled one last.
- Phones, a full-width bar: faces or logo and "$X raised" on the left,
  "Open" on the right, and under them both buttons, the filled one first
  and wider, the other with its short label ("Fund", "Apply").

Nothing else pins, floats or follows the reader: no section labels that
stick, no progress thread down the margin.

## A page that raises toward a goal

`/consciousness` and `/audit` collect money toward a target by a date. Use
this form only when the requester says the page is a raise and gives the
goal and the date. Start it with `new-page.mjs <slug> --prefix <xx> --raise`,
which fills `RAISE` and `TALK_TO_TEAM` in `data/rfp.ts`. The goal, the date
and the second phase's name are campaign terms the RFP does not hold, so
they are constants there, with who set them and when (the starter's date,
2099, is a placeholder).

The starter then builds the first four of these; the last three are yours.

- **The box** leads with what the pool has raised (`raisedUsd`), then
  "raised toward $Y by <date>"; a track in two parts, the first filling as
  money comes in and the second hatched, labelled "Phase 1 - Raising" and
  "Phase 2 - <what the money pays for>"; the backers' faces with the backer
  and application counts ("Be the first backer" before anyone has given);
  the two buttons; the tax line if this pool has one.
- **The fund button comes first and is the filled one**, in the hero and the
  bar. Its label uses the call's noun where "research" is wrong ("Fund the
  audits"). On a phone's bar the fund button keeps its full label and the
  apply button takes its short one (`APPLY_SHORT`).
- **The bar** shows "$X raised toward $Y" over the same track.
- **"Talk to us"** sits before the FAQs: the heading, one or two sentences
  on who should get in touch (a larger gift, a question about how the money
  is used, credits in place of cash), and one button, "Book a call", to the
  team's booking page.
- **A setup section says what the money makes possible**: a raise asks first
  for money, and a donor reads for reasons before a scientist reads the
  list.
- **The workspace guide** carries `GUIDE_FUNDING_LABEL` (the award size or
  the goal), because a raise's grant holds a token amount.
- If the two phases need more than their names, that is one FAQ ("Where does
  my money go?"), not a section.

`/consciousness` keeps its own pool panel (goal, track, phases) beside the
shared proposal list.

## A prize competition

`/lostlight` pays prizes for finished work instead of funding proposals up
front. Use this form when the call names prizes (places and amounts) and a
deadline. The starter has no flag for it yet: build it from `/lostlight`'s
`HeroCard.tsx` and `Prizes.tsx`. The places, amounts and deadline are the
call's terms, which the RFP holds only as text, so they are constants in
`content.ts` (`PRIZES`, `ENTRY_DEADLINE`) and show before the RFP loads.

- **The box** leads with the prizes: the total "in prizes", the days left to
  the deadline beside it, and the places in one row under it (1 $75,000 ·
  2 $50,000 · 3 $25,000). The funder and "$X raised" follow, from the live
  RFP, then the two buttons.
- **The prizes come straight after the hero**, before any setup section. A
  reviewer read the page as "background, the money, background again" when
  they sat between two setup sections; first the prizes, then the story in
  one run.
- **The prize section** is a headline, a short lead, the places as a podium
  (each amount as real text over its block), and, where the call says
  either answer can win, a card for what each would mean. Say plainly that a
  result against the idea can win as much as one for it ("Showing that the
  flashes are not real can win as much as confirming them"), not "null and
  refuting results are eligible".
- **Say it is a competition.** The top submissions win; not every team is
  paid. "Paid for finished work" was read as everyone being paid for their
  work.
- **Stays out:** a total under the podium ("$150,000 in all": the live fund
  can pass it, and the box already says it), a row of terms under the prize
  section (judging, paper requirements and further awards are FAQs), and
  buttons under it: the bar carries both.

## When to break the format

When the call has no list (it asks one thing), drop the list and let a setup
section carry the page. When it has no competing ideas, the setup section
can be the problem in two or three statements. When the subject gives the
"How to apply" graphic or a section a better form, use it. In each case say
in the report what you changed and why, in a sentence. What does not change:
the hero and its box, one headline per section, a picture for every item,
the order (setup, list, how to apply, next, FAQs, about, references), the
bar.
