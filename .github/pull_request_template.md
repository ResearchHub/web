## What

<!-- What changed, in plain words. -->

## Why

<!-- The problem or goal behind the change. -->

## Screenshots

<!--
For changes people can see: one to four screenshots of the changed area,
before and after when existing UI changed, and at phone width when the layout
differs there. Delete this section when nothing visible changed.
-->

## Data flow

<!--
Only when the change adds or changes how data moves: a new or changed API
call, hook, service, transformer, context, or backend payload. Delete this
section otherwise.

Draw a Mermaid swim lane (`sequenceDiagram`) with one lane per layer the change
touches. Wrap new steps in a green `rect`, changed steps in an amber `rect`, and
name removed steps in a `Note`. AGENTS.md, under "Pull requests", has an
example.
-->

## Checks

- [ ] `npm run lint` and `npm run type-check` pass
- [ ] Checked in the browser (say where: local dev, staging)
- New network requests: <!-- none, or which endpoints, where they fire, and why -->
