# Work Document Tracking ESLint Rule

This custom ESLint rule enforces that all work document pages include the `WorkDocumentTracker` component to ensure consistent analytics tracking.

## What it does

The rule runs on the work document pages listed under [Files affected](#files-affected) and checks that each one:

1. Imports `WorkDocumentTracker` from `@/components/WorkDocumentTracker`
2. Renders `<WorkDocumentTracker work={...} metadata={...} tab="..." />` with all three props

## Usage

```bash
# Lint only the work pages
npm run lint:work-pages

# The rule also runs as part of the full lint
npm run lint
```

`npm run type-check` does not run ESLint, so it will not catch a missing tracker.

### Error messages

```
Work document pages must import { WorkDocumentTracker } from '@/components/WorkDocumentTracker'.
Work document pages must render <WorkDocumentTracker work={...} metadata={...} tab="..." />.
WorkDocumentTracker is missing required <props>.
```

## Required pattern

Every work document page should follow this pattern:

```tsx
import { WorkDocumentTracker } from '@/components/WorkDocumentTracker';
import { SearchHistoryTracker } from '@/components/work/SearchHistoryTracker';

export default async function WorkPage({ params }: Props) {
  const work = await getWork(resolvedParams.id);
  const metadata = await MetadataService.get(work.unifiedDocumentId?.toString() || '');

  return (
    <PageLayout rightSidebar={<WorkRightSidebar work={work} metadata={metadata} />}>
      <Suspense>
        <WorkDocument work={work} metadata={metadata} defaultTab="paper" />
        <SearchHistoryTracker work={work} />
        <WorkDocumentTracker work={work} metadata={metadata} tab="paper" />
      </Suspense>
    </PageLayout>
  );
}
```

## Files affected

The rule is registered in `eslint.config.mjs` for these pages:

- `app/paper/[id]/[slug]/**/page.tsx`
- `app/post/[id]/[slug]/**/page.tsx`
- `app/proposal/[id]/[slug]/**/page.tsx`
- `app/question/[id]/[slug]/**/page.tsx`
- `app/report/[id]/[slug]/**/page.tsx`

## Enforcement

- `npm run lint` and `npm run lint:work-pages` report it.
- The pre-commit hook (lint-staged) runs `eslint --fix` on staged files, so a commit that touches one of these pages fails if the tracker is missing.
- ESLint editor extensions show it inline.
