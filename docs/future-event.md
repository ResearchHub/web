# Possible Worlds · event setup

The event page is **Star Sail at `/future`**. Its [print-ready QR](./future-qr/constellation.svg) points to `https://researchhub.com/future`. The former `/future/constellation` address redirects there, including its query string.

Other artwork remains available at:

- `/future/orbit` — Outer orbit (ringed planet) · [QR artwork](./future-qr/orbit.svg)
- `/future/atlas` — Terra incognita (polar atlas) · [QR artwork](./future-qr/atlas.svg)
- `/future/bloom` — Night bloom (botanical cyanotype) · [QR artwork](./future-qr/bloom.svg)
- `/future/keystone` — Keystone (architectural blueprint) · [QR artwork](./future-qr/keystone.svg)
- `/future/tide` — Turning tide (ocean woodcut) · [QR artwork](./future-qr/tide.svg)
- `/future/city` — Blue Hour (a sci-fi city with a rooftop beacon) · [QR artwork](./future-qr/city.svg)

For design review, add `?preview=1` to any URL. This runs the interaction without sending anything and enables **Browse editions** in the footer. Local development without a configured form also runs the interaction without sending. In production, the event URL needs a configured form to accept an answer; without one, the answer stays in the input. Preview and live sessions are separate.

## Connect a Google Form

1. Make a published, single-page Google Form accepting responses from anyone with the link. Turn off automatic email collection, the one-response limit, and sign-in restrictions.
2. Add a required short-answer **Response ID**, a **Paragraph** field for **Idea** with no custom length validation, and short-answer **Name** and **Email** fields. The last three must be optional in Google: the idea and contact details arrive at different times. The event page itself requires a nonblank idea for the first submission, and a name or valid email for an optional second submission.
3. Use **Pre-fill form** to put distinguishable sample values in all four fields, then get the prefilled link. From `https://docs.google.com/forms/d/e/FORM_ID/viewform?...&entry.123=example`, copy `FORM_ID` and each field's numeric `entry` ID into the `NEXT_PUBLIC_FUTURE_*` variables in `.env.example` (use `.env.local` locally or the deployment environment). The responder ID is not the editor ID. Rebuild after setting these public values.
4. Open the deployed URL **without** `?preview=1`. Submit one identifiable test idea and check that its row appears in Responses **before** entering contact details. Send one optional field and verify a second row with the same Response ID. The event QR should point to this non-preview URL.

## What is stored

Each explicit submit makes a URL-encoded POST to `https://docs.google.com/forms/d/e/FORM_ID/formResponse`. The initial row contains the response ID and the idea; the optional follow-up row contains the same ID and only the supplied contact fields. Join by ID when following up. Skipping or closing the page makes no additional request. No ResearchHub API, Google embed, login, or server endpoint is used.

Google Forms does not expose a readable success receipt to a cross-origin browser request. The page waits for the POST to settle before offering contact details and reports network failures; a closed or misconfigured form can still return an opaque response. The live row check above is how to verify acceptance. If a timeout occurs after delivery, a retry carries the same ID, so deduplicate by ID and row type.

The answer and stage stay in `sessionStorage` to survive refreshes in that tab and preserve the gold artwork. Contact details are never written to browser storage. Preview data is tab-local and is not included in the live collection.
