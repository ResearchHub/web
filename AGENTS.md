# ResearchHub Web

Next.js frontend for ResearchHub. All data comes from the Django API in
`researchhub-backend`, reached through `NEXT_PUBLIC_API_URL`. Read that repo
for API routes, permissions and payloads.

## Checks

- Run `npm run lint` and `npm run type-check` before finishing.
- The pre-commit hook runs Prettier, ESLint, and a full type-check, so a commit
  fails on a type error anywhere in the repo.
- The Playwright smoke tests in `smoke/` are the only test suite. They run
  against a running environment (see `README.md`).
- Add tests only when the user asks for them.
- If a change adds network requests (a new API call, or an existing call made
  more often), call it out prominently in the summary to the user: say which
  endpoints, where they are triggered, and why the data could not come from an
  existing response.

## Pull requests

- Start the PR body from `.github/pull_request_template.md`. Passing `--body`
  to `gh pr create` skips the template, so copy its sections in and delete the
  ones that don't apply.
- **Data flow:** when the change adds or changes how data moves (an API call,
  hook, service, transformer, context, or backend payload), fill in the
  template's Mermaid swim lane: one lane per layer touched, new steps in a green
  `rect`, changed steps in an amber `rect`, removed steps named in a `Note`.
  Skip it for UI-only changes. For example:

  ```mermaid
  sequenceDiagram
    participant C as Component
    participant H as Hook
    participant S as Service
    participant API as Django API
    C->>H: useProposalActivity(docId)
    H->>S: FeedService.getActivity(docId)
    rect rgba(34, 197, 94, 0.18)
      Note over S,API: New
      S->>API: GET /api/feed/?unified_document_id=
      API-->>S: results (snake_case)
    end
    rect rgba(245, 158, 11, 0.18)
      Note over H,S: Changed
      S-->>H: transformFeedEntry() now keeps reviews
    end
    H-->>C: entries
  ```

- **Screenshots:** when the change is visible, add one to four screenshots that
  show it, cropped to the changed area: before and after if existing UI
  changed, plus phone width if the layout differs there. Take them from the
  local dev server; for signed-in screens use the smoke account through
  Playwright. No screenshots for changes with nothing to see.
- `gh` can't upload images, and screenshots don't belong on the PR branch.
  Push them as a single commit to an orphan `pr-assets/<pr-number>` branch,
  built without a checkout:

  ```bash
  tree=$(for f in "$SHOTS"/*; do printf '100644 blob %s\t%s\n' "$(git hash-object -w "$f")" "$(basename "$f")"; done | git mktree)
  sha=$(git commit-tree "$tree" -m "Screenshots for PR <n>; not for merging")
  git push origin "$sha:refs/heads/pr-assets/<n>"
  ```

  Then link each image by that commit's SHA (the repo is private, so these
  render for org members):
  `<img src="https://github.com/ResearchHub/web/blob/<sha>/<file>?raw=true" width="400" alt="...">`

## Dependencies

- Use Node 24 (`.nvmrc`) with npm 11. `package.json` `devEngines` requires npm
  11, so npm 10 (bundled with Node 22) fails with `EBADDEVENGINES`.
- Font Awesome Pro installs from a private registry. Its token lives in a
  gitignored `.npmrc` at the repo root, so a fresh clone or git worktree needs a
  copy of it before `npm install` works.

## Dev server pitfalls

- The `nextjs-agent-rules` block at the end of this file is managed by Next:
  when an agent starts `next dev` and the block is missing or out of date for
  the installed Next version, Next rewrites it. Keep it committed; if a Next
  upgrade changes it, commit the new block with your work.
- If `npm run type-check` fails only inside `.next/dev/types` (for example after
  deleting a route), delete `.next/dev/types` and rerun; `next dev` regenerates
  it.
- If pages reload endlessly in dev, the `.next/dev` cache is stale: stop the
  server, move `.next` aside, and start again.

## Conventions

- Data flows component → hook → service → `ApiClient` (`services/client.ts`),
  which attaches the auth token and throws `ApiError`. It works in server and
  client components; `ApiClient.getPublic` sends no token. Services are
  `services/*.service.ts` classes of static methods. Don't add `app/api/*`
  routes that only forward calls to Django; add a service method and a hook.
- The API returns snake_case. Each domain file in `types/` defines the camelCase
  model and a `transform*` function. Transformers live in `types/`, not in
  services. New ones are built with `createTransformer` (`types/transformer.ts`),
  which keeps the original payload on `.raw`; some older ones (`comment`,
  `bounty`, `review`, ...) are plain functions without `.raw`, so check before
  relying on it. Services return transformed models.
- Keep services and transformers to data; display formatting belongs in
  components.
- Format dates with `utils/date.ts` and money with `utils/currency.ts` /
  `utils/number.ts`. Money shown to users follows their USD/RSC choice
  (`useCurrencyPreference` in `contexts/CurrencyPreferenceContext.tsx`).
- When possible and reasonable, prefer updating an API endpoint to include the
  data a view needs over making additional network requests to other endpoints
  to fetch it.
- `app/layouts/PageLayout.tsx` is the standard page shell.
- Look for an existing component before writing a new one. Build UI from
  `components/ui/` (`Button`, `Tabs`, `BaseModal`, ...) and merge class names
  with `cn()` from `utils/styles.ts`. Modals go in `components/modals/`.
- Show errors to users with a `react-hot-toast` toast, worded without internal
  details.
- Shared state lives in React contexts in `contexts/`.
- Analytics events go through `AnalyticsService.logEvent` with a `LogEvent`
  constant (`services/analytics.service.ts`).
- Icons come from `lucide-react` by default.
- Import with the `@/` alias.
- `proxy.ts` sends every route in its matcher through sign-in; a public route in
  the matcher needs its own branch there.

## Styling

- Tailwind scans only `app/` and `components/` (`tailwind.config.ts`). A class
  written only in `hooks/`, `utils/`, `constants/` or elsewhere is not
  generated; keep class strings in those two folders.
- Use the theme's colors (`primary`, `gray`, `rhBlue`, `navy`, ...) and custom
  breakpoints (`mobile`, `tablet`, `right-sidebar`, ...) from
  `tailwind.config.ts` before arbitrary values.

## Skills

Repo skills live in `.agents/skills/` (`rfp-landing-page`, `grill-me`).
`.claude/skills/` holds a committed symlink to each so Claude Code loads them;
add a link there when adding a skill. Agents that don't load skills should read
the matching `SKILL.md` before that kind of work, such as building an RFP
landing page.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
