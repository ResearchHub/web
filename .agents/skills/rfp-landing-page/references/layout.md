# The layout, section by section

The page is mostly the same on every RFP. A reader who has seen one knows
where things are on the next, and a reviewer can tell at a glance what is
missing. For each section: what it is for, what goes in it, what stays out.
The starter (`assets/page`, written to `app/<slug>` by `new-page.mjs`)
already builds every one of these; the file named in each heading is where.

Contents: the hero · the setup sections · the list · how to apply · what
happens next · FAQs · About ResearchHub · references · footer · the bar at
the bottom · a page that raises toward a goal · when to break the format.

## The hero (`Hero.tsx`, `HeroCard.tsx`, `HeroArt.tsx`)

**For:** in one screen, what is not known, that money is on the table, and
the two things a visitor can do.

**In it, and nothing else:**

- Top left: the back arrow and the ResearchHub logo (home).
- Top right: "How to apply", which scrolls to that section. Beside it a
  "More" menu that only people who may edit the RFP can see (`AdminMenu`):
  the RFP's own page redirects here, so this is their way to "Edit".
- The headline: eight words or fewer, a question or a call to act, its last
  word or two in the accent.
- One paragraph, two or three short sentences: what is not known, then what
  the call funds.
- The box:
  - the amount raised, large: the funder's amount plus what others have
    added (`totalUsd`, which is `getGrantBadgeAmount`), then "raised";
  - the funder's logo, and "Funded by" their name linked to their author
    profile, with backer and application counts under it when there are any;
  - two buttons: apply first (filled, the accent), fund second (outlined);
  - as a footer, "Tax deductible on qualifying contributions", once that is
    confirmed for this RFP's pool.
- The figure: animated, and the centrepiece. From tablet up the text takes
  the left 58% and the figure stands to the right behind it; on phones the
  figure takes the top 40% of the screen and the text follows under it.
  Scrims in the page's ground keep the text readable over it.

**Stays out:** a line above the headline (the call's name, "Open", a
category); a caption or credit on the figure; a hint about how to play with
it; a strip of terms under the box (deadline, length, award size); a second
link in the box; share, save or follow buttons. Each was on a page once and
was removed. The terms a strip would carry are in "How to apply" and the
FAQs.

Every figure in the box is the live RFP's. Before the RFP is loaded the box
says "Opening soon" and the buttons only say the call opens soon.

## One to three setup sections (`Ideas.tsx` is the default)

**For:** what a reader needs before the list makes sense: the competing
explanations, the parts of the problem, why it is open.

**Default: the row.** A headline, then three to seven ideas side by side in
one row that scrolls sideways where it does not fit (arrows on wide screens,
swipe on phones, the row bleeding off the right edge so a cut-off item shows
there is more). Each idea is a large numeral, a small animated icon, a plain
name, one or two sentences, and at most one labelled line that every idea
shares ("When it lets go: …"). It is modelled on "Consciousness is an open
problem" on `/consciousness`.

Other forms that have worked, when the material calls for them:

- Two or three short statements beside one picture that carries the point
  (`/audit`, "Much of biomedical research does not hold up").
- A sideways timeline of the field's history (`/consciousness`). Only with
  sourced dates and faces you have the right to show.

One section is the usual number. Add a second or third only for material
that the list cannot carry. Every one of them is a headline and pictures;
none is a block of text.

**Stays out:** a lead that repeats the headline; a footnote under the row
("Each idea is summarised…"); a "known as" or "proposed by" line under each
idea; the funder's stance on the ideas (a FAQ).

## The list (`Items.tsx`)

**For:** what the funder would like to see done. This is the longest section
and the one a scientist reads.

**In it:** a headline; optionally one or two sentences; then one row per
item, picture on one side and text on the other, sides alternating down the
page (on phones the picture first, then the text). Each item has:

- its own animated picture, in a rounded plate;
- its number and a title of eight words or fewer;
- two or three sentences;
- up to two labelled lines with a small icon each, the same two labels on
  every item (`/knots`: "Might show", "Likely needs"; `/consciousness`:
  "Would support it", "Would count against it").

It ends, under a rule, with a centred invitation to propose something not
listed ("Or suggest a new study.", one line of text) and the apply button.

**Stays out:** groups or sub-headings inside the list (one flat list, in the
funder's order); a tag above an item's title ("Start now"); a kind or type
line under it; a disclosure that hides an item's detail (it is all on the
page); a link out to the funder's own write-up of the item.

The list has as many items as the call has. If that is more than about a
dozen, ask whether some should be left out; do not decide it yourself.

## How to apply (`HowToApply.tsx`)

**For:** exactly what to send. It is the last section before the questions,
and "How to apply" in the hero and in the bar scrolls here.

**In it:** the headline "How to apply."; one or two sentences on what is
asked for and how long it is; the parts of an application as a numbered
list of three to five actions, each a title and one line ("Describe your
study: what you would measure, in whom, and what it might show"); the apply
button; and beside it a graphic. The starter's graphic is the application
itself as a sheet of paper that writes itself part by part; replace it if
the subject offers something better, and keep it a picture of the thing
asked for.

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

**In it:** the heading "FAQs" on the left and eight one-line questions on
the right, each a `<details>` that opens to one or two sentences. Set as on
`/consciousness`: plain sans questions at 18px, a plus that turns. The first
is "How do I apply?", and where its answer names the apply button those
words do what the button does. The usual eight: how to apply, who can apply,
the deadline, award size and overhead, how decisions are made, whether your
own idea is welcome, then two this call raises.

**Stays out:** long answers; questions in a display face; more than about
eight; safety or care conditions shortened until they no longer say what
the call requires.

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

It appears once the hero's buttons scroll off screen and stays to the end.

- Wide screens, a floating pill: the backers' faces (up to four), or the
  funder's logo while no one else has given; "$X raised · Open"; "How to
  apply" (from 1024px); the fund button, then the apply button.
- Phones, a full-width bar: faces or logo and "$X raised" on the left,
  "Open" on the right, and under them the apply button (wider) and "Fund".

Nothing else pins, floats or follows the reader: no section labels that
stick, no progress thread down the margin.

## A page that raises toward a goal

`/consciousness` and `/audit` collect money toward a target by a date, which
changes four things. Use this form only when the requester says the page is
a raise and gives the goal and the date; they are campaign terms the RFP
does not hold, so they are constants in `data/rfp.ts` with who set them.

- The box leads with "$X raised toward $Y by <date>", a progress track, and
  the backers' faces and count in place of the funder line.
- The fund button comes first, and is the filled one, in the hero and the
  bar.
- The bar shows the progress track.
- A "Talk to us" block (a booking link, `TALK_TO_TEAM`) sits before the
  FAQs, for larger gifts.

`/consciousness` also lists the proposals received so far beside the pool,
which makes a request of its own once the page loads. Anything like it
needs the requester's agreement and a line in the report (`AGENTS.md`).

## When to break the format

When the call has no list (it asks one thing), drop the list and let a setup
section carry the page. When it has no competing ideas, the setup section
can be the problem in two or three statements. When the subject gives the
"How to apply" graphic or a section a better form, use it. In each case say
in the report what you changed and why, in a sentence. What does not change:
the hero and its box, one headline per section, a picture for every item,
the order (setup, list, how to apply, next, FAQs, about, references), the
bar.
