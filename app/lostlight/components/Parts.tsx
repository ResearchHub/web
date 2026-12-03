import type { ReactNode } from 'react';
import { cn } from '@/utils/styles';
import { REFERENCES, type Headline } from '../data/content';

/** True when the page's ground is dark: the ResearchHub logo is then drawn white. */
export const ON_DARK = true;

/** The page's column. */
export function Wrap({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn('mx-auto w-full max-w-[1200px] px-5 tablet:px-10 content-lg:px-12', className)}
    >
      {children}
    </div>
  );
}

const CITE = /\[\[([\w-]+)\]\]/g;

/** The number a reference carries on the page, by its key; 0 when there is none. */
function referenceNumber(key: string): number {
  return REFERENCES.findIndex((r) => r.key === key) + 1;
}

/** A sentence without its `[[key]]` marks, for metadata and the workspace guide. */
export function plain(text: string): string {
  return text
    .replace(CITE, '')
    .replace(/\s+([.,;:])/g, '$1')
    .trim();
}

/**
 * A sentence from `content.ts`, with each `[[key]]` shown as that
 * reference's number, linked to its entry under References. On a page that
 * states sourced figures, this is how a figure carries its source.
 */
export function Cited({ text }: { text: string }) {
  const parts = text.split(CITE);
  if (parts.length === 1) return <>{text}</>;
  return (
    <>
      {parts.map((part, i) => {
        if (i % 2 === 0) return part;
        const n = referenceNumber(part);
        if (n === 0) return null;
        return (
          <sup key={i} className="ml-px text-[0.68em] leading-none">
            <a
              href={`#reference-${n}`}
              aria-label={`Reference ${n}`}
              className="px-px text-[var(--ll-mute)] no-underline transition-colors hover:text-[var(--ll-text)]"
            >
              {n}
            </a>
          </sup>
        );
      })}
    </>
  );
}

/** A headline's words, the last of them in the accent. */
export function HeadlineText({ head }: { head: Headline }) {
  return (
    <>
      {head.text} <em>{head.emphasis}</em>
    </>
  );
}

/**
 * A section's headline, and its only title: nothing sits above it (no
 * label, no number) and no subtitle sits under it.
 */
export function SectionHead({
  id,
  head,
  className,
}: {
  id: string;
  head: Headline;
  className?: string;
}) {
  return (
    <h2
      id={id}
      className={cn(
        'll-reveal ll-display max-w-[15em] text-[clamp(34px,4.4vw,62px)] leading-[1.02]',
        className
      )}
    >
      <HeadlineText head={head} />
    </h2>
  );
}

/** The optional paragraph under a section's headline: one or two short sentences. */
export function Lead({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn('ll-reveal ll-prose mt-6 max-w-[36em] tablet:text-[18px]', className)}>
      {children}
    </p>
  );
}

/** A section of the page. */
export function Section({
  id,
  labelledBy,
  children,
  className,
}: {
  id?: string;
  labelledBy: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={cn('scroll-mt-10 py-16 tablet:py-28', className)}
    >
      <Wrap>{children}</Wrap>
    </section>
  );
}
