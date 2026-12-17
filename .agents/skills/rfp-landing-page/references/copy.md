# The words

Every word that is the page's own is in `app/<slug>/data/content.ts`,
written before any picture is drawn. (The few words every page shares, such
as "raised", "Backed by" and the About paragraph, live in the components.) This file says how few there are, what is not written
at all, and how to shorten a funder's call without changing what it says.

Contents: who reads it · how much text · what is not written · shortening a
call faithfully · leaving something out · names and labels · the hero ·
FAQs · fixed text · where the content comes from · check yourself.

## Who reads it

Two readers at once: a curious stranger who gives the page ten seconds, and
a scientist deciding whether to apply. The stranger reads the headline, the
hero's paragraph and the pictures. The scientist reads the list and "How to
apply". Neither reads small grey text, and both are put off by a wall of it.

Write for the stranger: plain words, short sentences. The scientist loses
nothing by it.

## How much text

These are the sizes the last page ended at after two rounds of cuts. They
are ceilings, not targets: where the call gives an item one line, the item
is one line. A first draft that is longer will be sent back.

| Piece                            | Size                                                                                                                 |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Hero headline                    | 8 words or fewer (the three pages: 6, 6 and 7), and three lines or fewer on a phone                                  |
| Hero paragraph                   | 2 or 3 sentences, 25 to 45 words                                                                                     |
| Section headline                 | 8 words or fewer                                                                                                     |
| Lead under a headline            | optional; 1 or 2 short sentences, under 30 words                                                                     |
| An idea in the row               | a name of 3 to 5 words, 1 or 2 sentences (about 25 words), and at most one labelled line of about 10                 |
| An item in the list              | a title of 8 words or fewer, 2 or 3 sentences (about 40 words), two labelled lines of about 20 each: about 90 in all |
| A part of "How to apply"         | a title of 3 to 6 words and one line of 15 or fewer                                                                  |
| A step of the timeline           | a title of 5 words or fewer and 1 or 2 sentences, under 25 words                                                     |
| A FAQ                            | a question of 8 words or fewer; an answer of 1 or 2 sentences                                                        |
| The whole page, references aside | about 1,700 words with an eleven-item list; about 600 with none; 450 to 750 for a raise with a short list            |

If a section seems to need more than its size, it needs a picture instead,
or part of it belongs in a FAQ.

`inspect-page.mjs` prints the page's words without references (the number
to hold against the last row) and, apart, the words in the closed FAQ
answers.

**A lead earns its place by saying what the headline cannot**: who the
section is for, or what to do with it ("We are looking for scientists to
propose studies. Here are eleven ideas that interest us."). A lead that
describes the list ("They are listed in the order they build on one
another, not by importance") is the kind that is cut. Most sections have
none.

## What is not written

Each of these was on a page and was taken off at review, usually with the
words "just the title does the job". Do not write them in the first place.

| Not this                                                                                    | Because                                           |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| A label, number or status above a headline ("1 · The problem", "Knots of Existence · Open") | A section's headline is its only title            |
| A subtitle under an item's title ("Survey and interviews")                                  | The title and the picture say what it is          |
| A tag above an item's title ("Start now")                                                   | It sorts the list for the reader, who did not ask |
| "Known as…", "Proposed by…", "From the project's proposal · 2026"                           | Provenance is for References                      |
| A caption or footnote under a figure ("A schematic, not a measurement")                     | A picture that needs explaining needs redrawing   |
| A hint beside an interactive figure ("Move across a cold spot")                             | People find it or they do not; both are fine      |
| A strip of terms under the hero ("One page · No deadline · …")                              | The same facts are in How to apply and the FAQs   |
| A lead that restates its headline ("Thirteen ideas, in the order…")                         | It adds a paragraph and no information            |
| A note under a section ("Each idea is summarised from…")                                    | Small print reads as a disclaimer                 |
| A closing note at the foot of the page                                                      | The footer is one line                            |
| "Where this call is hosted" under About ResearchHub                                         | The heading says it                               |

A fact a reader needs still appears: in the section it belongs to, or in a
FAQ, once. What goes is the small grey sentence that repeats, qualifies or
attributes.

The small lines a page does carry are the tax line at the foot of the box,
a raise's two phase names, the "As of" date under ResearchHub's totals, and
the footer. One hint is allowed: "Swipe to see them all" over a row on a
phone, which belongs to the control. A hint beside a figure is not.

## Shortening a call faithfully

The page shortens the funder's call. It does not improve on it.

- **Add nothing.** No claim, number, example, benefit or deadline the funder
  did not write. If the page would be better with a fact the call lacks, ask
  for it; do not supply it.
- **Keep the hedges.** "As far as is known", "might", "it is hoped", "perhaps
  the cheapest test" stay. A shorter sentence must not be a stronger one.
  Cut the examples and the repetition, not the "might".
- **Use a plain name, and gloss a term once.** "A pinched blood vessel", not
  "Perforators". Where the funder's term must appear, explain it the first
  time ("the perforators, the small arteries that pierce the fascia") and
  nowhere else.
- **Keep the reader on the page.** Do not link to the funder's own site,
  paper or repository. Whatever a reader would have followed a link for goes
  on the page, shortened. References to other people's published work keep
  their links.
- **Keep conditions whole.** What the call requires of applicants (ethics
  review, care of participants, who is eligible) may move to a FAQ; it may
  not be thinned until it no longer says what the call says.
- **Counts match.** If a sentence says "eleven ideas", the list has eleven.
  Check every number word against the data after any change.
- **A condition outranks a size.** Where "keep conditions whole" and a word
  budget disagree, the condition wins: a FAQ answer may take a third
  sentence, and a requirement on the application may be a part of its own
  under "How to apply".
- **Write symbols as they print.** 10⁻¹³ s, not 10^-13; ħ, not h-bar. Where
  a symbol needs a subscript a plain string cannot carry (E_G), say it in
  words.

What a faithful cut looks like, from `/knots`. The call's own account of one
study, and the page's:

> _Call (a title and a line, with the detail on the funder's site):_
> "Whether another hand can feel a knot. Blinded reliability study
> (test–retest and inter-rater)."
>
> _Page:_ "**Whether another hand can feel a knot.** People who say they
> feel knots might mark them twice, an hour apart, while two examiners mark
> what they find by touch, all blind to each other's marks. Do they agree?
> _Might show:_ whether a knot its owner feels can be felt by others too. If
> not, later studies would have to rely on owners' own marks."

The study type's jargon is gone, the design is said in one plain sentence
drawn from the funder's own page, and "might" is still there.

And the same for the parts of an application. The call lists topics; the
page gives actions, and leads with the applicant's own study:

> _Call:_ "Your reading of the list." · "What you would do." · "Who would do
> it." · "Time and cost."
>
> _Page:_ "Describe your study" · "Introduce your team" · "Give a rough
> timeline and cost" · "Tell us where you would start"

## Leaving something out

Shortening is yours. Leaving out is not. Every question the call asks,
every item it lists and every condition it sets appears somewhere on the
page, however briefly. If you think a part should go (a second topic, items
that do not fit, a section the funder may not have meant), say so to the
requester with your reason and wait for a yes. On `/knots` the call's
second question and its two studies were removed, on the requester's word,
after the page had been built with them.

When something is left out, other things hang on it: its references, the
conditions and help lines that exist because of it, a count elsewhere on
the page, a line in "How to apply". List each and say what you did with it.
Say what was left out, and on whose word, in the comment at the top of
`content.ts`, and say in your report that the page and the RFP post now
differ.

## Names and labels

- **Call it what the call calls it.** If the call asks for a letter of
  intent, the page never says "proposal": `DOCUMENT_NAME` is `'letter of
intent'`, `DOCUMENT_PLURAL` is `'letters'` (the counts in the box), the
  button is "Write a letter of intent", `APPLY_SOON` is "Letters open soon."
  (what the button says before the RFP is live), and the guide carries
  `documentName` so the workspace says it too. The tab that lists them is
  the exception: it says "Submissions" (`proposalsLabel` in `TABS`).
- **Unless the call's word is jargon.** When a general reader would not
  know the call's word, use a plain one and keep what the word requires.
  `/lostlight`'s call asks for a "pre-registration"; the page says
  "submission" everywhere and still says it is written before any analysis.
  The same goes for a field's words in the pictures' prompts and the
  figures: "loupe" became "magnifier", and "null and refuting results"
  became "showing the flashes are not real".
- **The call has two names.** `CALL_NAME` is its short name, as it reads in
  "the … call" (the bar before the RFP loads, the workspace's opening line).
  `CALL_FROM` is who it is from, as it reads after "A request for proposals
  from" in the footer: the programme or the funder. When the call's title is
  a question, neither of them is the title.
- **The apply button is a verb and the document**: "Submit a proposal",
  "Write a letter of intent". The fund button is "Fund the research" (or the
  call's own noun: "Fund the audit"); "Fund" on a phone's bar.
- **Headlines say the thing.** "Seven ideas about what a knot is." "What a
  study could look at." A plain, general headline is better than a clever
  one. End on the word that carries it; that word takes the accent.
- **One name per thing.** If the row calls them "ideas", the list's text does
  not call them "accounts" or "hypotheses".

## The hero

The headline is a question the call wants answered ("What does a foam roller
release?") or the one thing the page asks ("Fund the audit of biomedical
research."). It is not the call's name ("Knots of Existence"); when the
call's title is itself the question, the question is the headline. Nothing
of the page's own sits above it: the one line there, "Backed by" and the
funder, comes from the live RFP.

Where the page makes ResearchHub's own case and there is no funder's
question to quote, state what the call is for. "Who tests a drug nobody
owns?" was sent back as "related but ... not punchy enough"; the requester's
own sentence, "We want to test drugs whose patents have expired", became the
headline: "Test the drugs whose patents have expired." Ask the requester to
say the aim in a sentence, and use that sentence. A clever or oblique
question loses to it.

The paragraph is: what is not known, in one or two sentences a stranger can
follow; then what the call funds, in one. For example:

> Some knots in the body can hold for years, then let go in seconds, with a
> release the person feels at once. As far as anyone knows, that moment has
> never been recorded. This call funds studies that could find out what such
> a knot is.

No amount, no deadline, no funder's name: the box under it and the line
above the headline show those, live. Keep it to about 35 words where you
can: on a phone the paragraph is what pushes the box's buttons off the first
screen.

## FAQs

Up to eight, each a one-line question and an answer of one or two
sentences.

1. How do I apply? (The answer names the apply button, which the page makes
   clickable, and says where applications are posted.)
2. Who can apply?
3. Is there a deadline?
4. How large are awards, and is overhead allowed?
5. How are decisions made? (Or "How are letters weighed?")
6. Can I propose my own idea?
7. and 8. What this call would be asked that the page has not answered:
   which cases it means, what care a study must take, whether theory-only
   work counts.

**Keep a question only if the call or the requester answers it.** The list
above is where to start, not a form to fill. If the call sets no deadline
and says so, "Is there a deadline?" stays ("No. Letters are read as they
arrive."). If the call says nothing about overhead, that question goes, and
one this call does raise takes its place. An answer that reports what the
call does not say ("The call sets no rule on overhead") is a sign the
question should not be there.

Answers state what the call states. A statement the team wants that the
call does not make (how fast decisions come) is theirs to give you, and
`content.ts` says whose it is. A page that asks first for money also
answers a donor: where the money goes, and what happens if the goal is not
reached.

## Fixed text

The same on every page; do not rewrite:

- About ResearchHub: "ResearchHub is an open science platform where
  researchers publish, peer review, fund and discuss scientific research.
  Its mission is to accelerate the pace of scientific research."
- The tax line: "Tax deductible on qualifying contributions".
- The footer: "A request for proposals from <the call's name>, hosted on
  ResearchHub."
- Headings: "How to apply.", "FAQs", "About ResearchHub", "References".
- The top-right link: "How to apply".

## Where the content comes from

Two kinds of page, and the rule differs.

- **A funder wrote the call** (`/knots`). The call and the funder's own
  material are the only sources. Shorten them; add nothing.
- **ResearchHub is making the case itself** (`/consciousness`, `/audit`,
  whose RFP posts are short and point back to the page). Here the argument
  and the facts come from the requester, and the page may state figures and
  history that no call contains. Still nothing is invented: a figure without
  a source does not go on the page.

On a page that states figures, each one carries its source. Give the
reference a `key` in `REFERENCES` and end the sentence with `[[key]]`; the
page prints the reference's number there, linked to its entry. Check each
figure against the source itself, not against the notes you were given:
where the two differ, the source wins, and your report says so. If a
publisher refuses the fetch, check the same article's record elsewhere
(PubMed, Europe PMC) and say which you used. Say in
`content.ts` when the sources were checked.

Amounts follow from this. What has been raised, what the funder put up and
whether the call is open are never typed: they are the live RFP's. What may
be typed is what the RFP does not hold: an award size the call states (a
FAQ), a raise's goal and date (`RAISE` in `data/rfp.ts`), and a sourced
figure in the argument.

If you are given only a short call and no other material, build the
sections the call supports and say in your report which ones are thin for
want of material. Do not pad them.

## Check yourself

Before building anything, read `content.ts` top to bottom as the stranger,
then:

- Is every size in the table met? Count the hero paragraph and three items.
- Is there any sentence above a headline, under a title, or under a figure?
- Could any sentence be cut without losing a fact? Cut it.
- Does every claim trace to a sentence in the call or the funder's
  material? Is every hedge still there?
- Does the page name the document the way the call does, everywhere?
- Is any amount raised, funder's amount or funder's name typed into the
  words?
- Does every FAQ answer say something the call or the requester said?
- Does any lead only describe the section under it?

After building, `scripts/inspect-page.mjs` reports the word count of each
section and lists text above headlines, small print, uppercase labels and
every dollar amount on the page, for you to check against these rules.
