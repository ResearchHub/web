# Possible Worlds · event setup

The event page is **Orbital Lift at `/future`**. Its [print-ready event QR](./future-qr/event.svg) still points to `https://researchhub.com/future`; already-printed event codes do not need replacing. The [edition-specific QR](./future-qr/lift.svg) and existing `/future/lift` links open the same experience. The legacy `/future/constellation` event address still redirects to `/future`, including its query string.

Other artwork remains available at:

- `/future/orbit` — Outer orbit (ringed planet) · [QR artwork](./future-qr/orbit.svg)
- `/future/atlas` — Terra incognita (polar atlas) · [QR artwork](./future-qr/atlas.svg)
- `/future/star-sail` — Star Sail (a vessel drawn as a constellation) · [QR artwork](./future-qr/constellation.svg)
- `/future/bloom` — Night bloom (botanical cyanotype) · [QR artwork](./future-qr/bloom.svg)
- `/future/keystone` — Keystone (architectural blueprint) · [QR artwork](./future-qr/keystone.svg)
- `/future/tide` — Turning tide (ocean woodcut) · [QR artwork](./future-qr/tide.svg)
- `/future/city` — Blue Hour (a sci-fi city with a rooftop beacon) · [QR artwork](./future-qr/city.svg)
- `/future/neon` — Neon Skyway (an illuminated span across a neon skyline) · [QR artwork](./future-qr/neon.svg)
- `/future/harbor` — Cloud Harbor (a crescent terrace and waterfall above the clouds) · [QR artwork](./future-qr/harbor.svg)
- `/future/garden` — Pelagic Garden (a shell-shaped ocean conservatory) · [QR artwork](./future-qr/garden.svg)
- `/future/earthport` — Earthport (the elevator’s waterfront terminus) · [QR artwork](./future-qr/earthport.svg)
- `/future/rimlight` — Rimlight (a terraced lunar crater city) · [QR artwork](./future-qr/rimlight.svg)
- `/future/inward` — Inward Sky (a river city inside a rotating habitat) · [QR artwork](./future-qr/inward.svg)

For design review, add `?preview=1` to any URL. This runs the interaction without sending anything and enables **Browse editions** in the footer. Every other visit, including local development, sends to the live form. Preview and live sessions are separate.

## The Google Form

The page posts to the published form [Scicon 2026 Registration](https://docs.google.com/forms/d/e/1FAIpQLSfTYMyFE4_oJt_vt4X_FxBuIFyKt0o5FEFFr1YLsjrewBZS1g/viewform). Its responder ID and entry IDs are constants in `services/future-form.service.ts`; they are public, so they live in code rather than environment variables.

The form has four short questions, all optional in Google: **Response ID**, **Idea** (paragraph, no length validation), **Full Name** and **Email Address**. The idea and contact details arrive at different times, so none can be required. Keep it accepting responses from anyone with the link: no sign-in or organization restriction, no email collection, no one-response limit. Any of these makes every submission fail silently.

To use another form, use **Pre-fill form** with sample values in all four fields, get the prefilled link, and copy `FORM_ID` from `https://docs.google.com/forms/d/e/FORM_ID/viewform?...` and each numeric `entry.` ID into the service. The responder ID is not the editor ID.

Before the event, open the deployed URL **without** `?preview=1`, submit one identifiable test idea and check that its row appears in Responses, then send a name or email and check for a second row with the same Response ID.

## What is stored

Each explicit submit makes a URL-encoded POST to `https://docs.google.com/forms/d/e/FORM_ID/formResponse`. The initial row contains the response ID and the idea; the optional follow-up row contains the same ID and only the supplied contact fields. Join by ID when following up. Skipping or closing the page makes no additional request. No ResearchHub API, Google embed, login, or server endpoint is used.

Google Forms does not expose a readable success receipt to a cross-origin browser request. The page waits for the POST to settle before offering contact details and reports network failures; a closed or misconfigured form can still return an opaque response. The live row check above is how to verify acceptance. If a timeout occurs after delivery, a retry carries the same ID, so deduplicate by ID and row type.

After an idea the title becomes a thank-you; once the visitor leaves details or chooses No thanks, **Add another idea** opens a blank box. A refresh always opens a blank idea. Only the response ID (and whether details were already sent) stays in `sessionStorage`, so every idea and contact row from one tab shares an ID, and someone who already left details is not asked again. Ideas and contact details are never written to browser storage. Preview data is tab-local and is not included in the live collection.
