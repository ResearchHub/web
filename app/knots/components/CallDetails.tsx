import { ArrowUpRight, Plus } from 'lucide-react';
import { DETAILS, DETAILS_TITLE } from '../data/content';
import { Section } from './Parts';

const LINK = /\[([^\]]+)\]\(([^)]+)\)/g;

/** A paragraph or list item of the call, with its `[words](url)` as links. */
function Linked({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(LINK)) {
    const at = match.index ?? 0;
    parts.push(text.slice(last, at));
    parts.push(
      <a
        key={at}
        href={match[2]}
        target="_blank"
        rel="noopener noreferrer"
        className="text-[var(--k-text)] underline decoration-[color:var(--k-line-2)] underline-offset-4 transition-colors hover:decoration-current"
      >
        {match[1]}
      </a>
    );
    last = at + match[0].length;
  }
  parts.push(text.slice(last));
  return <>{parts}</>;
}

/**
 * The rest of the call, section by section (`DETAILS`): closed until opened
 * and built like the FAQs under it, with a way to the call in full on the
 * RFP's own page (`rfpHref`) under the heading.
 */
export function CallDetails({ rfpHref }: { rfpHref: string | null }) {
  return (
    <Section
      id="details"
      labelledBy="details-title"
      className="border-t border-[color:var(--k-line)] tablet:py-24"
    >
      <div className="grid grid-cols-1 gap-8 content-md:grid-cols-12 content-md:gap-16">
        <div className="content-md:col-span-4">
          <h2 id="details-title" className="k-serif text-[clamp(36px,4.4vw,60px)] leading-none">
            {DETAILS_TITLE}
          </h2>
          {rfpHref && (
            <a href={rfpHref} className="k-btn k-btn-line mt-7 h-11 px-5 text-[14px]">
              Read the full call
              <ArrowUpRight aria-hidden className="h-4 w-4" strokeWidth={2.2} />
            </a>
          )}
        </div>
        <div className="content-md:col-span-8">
          {DETAILS.map((detail) => (
            <details
              key={detail.title}
              className="group border-b border-[color:var(--k-line)] first:border-t"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[18px] leading-snug transition-colors hover:text-[var(--k-amber)]">
                {detail.title}
                <Plus
                  aria-hidden
                  className="k-plus h-5 w-5 shrink-0 text-[var(--k-mute)] transition-transform"
                />
              </summary>
              <div className="max-w-[42em] space-y-4 pb-7 pr-10 text-[15px] leading-[1.65] text-[var(--k-soft)]">
                {detail.body.map((part, i) =>
                  typeof part === 'string' ? (
                    <p key={i}>
                      <Linked text={part} />
                    </p>
                  ) : (
                    <ul key={i} className="list-disc space-y-2.5 pl-5 marker:text-[var(--k-warm)]">
                      {part.map((point) => (
                        <li key={point}>
                          <Linked text={point} />
                        </li>
                      ))}
                    </ul>
                  )
                )}
              </div>
            </details>
          ))}
        </div>
      </div>
    </Section>
  );
}
