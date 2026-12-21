import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export interface HeroLink {
  readonly label: string;
  readonly href: string;
  readonly external?: boolean;
}

/**
 * The top of a page in /fund's look: the page's headline and a line under it
 * on the left, quiet links under that, and a block of the page's own beside
 * them from 1024px up (under them on narrower screens).
 */
export function SplitHero({
  id,
  title,
  lead,
  links,
  aside,
}: {
  /** The headline's id, for the section's label. */
  readonly id: string;
  readonly title: ReactNode;
  readonly lead: ReactNode;
  readonly links?: readonly HeroLink[];
  readonly aside: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="grid gap-8 text-navy lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:items-center lg:gap-10 wide:grid-cols-[minmax(0,440px)_minmax(0,1fr)] wide:gap-12"
    >
      <div className="flex flex-col">
        <h1
          id={id}
          className="text-pretty text-[38px] font-semibold leading-[1.02] tracking-[-0.05em] tablet:!text-[56px] lg:!text-[48px] wide:!text-[56px]"
        >
          {title}
        </h1>
        <p className="mt-5 text-[17px] leading-relaxed text-navy/70">{lead}</p>
        {links && links.length > 0 && (
          <p className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[14px] font-semibold">
            {links.map((link) =>
              link.external ? (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center gap-1 text-primary-600 hover:text-primary-700"
                >
                  {link.label}
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </a>
              ) : (
                <Link
                  key={link.href}
                  href={link.href}
                  className="group flex items-center gap-1 text-primary-600 hover:text-primary-700"
                >
                  {link.label}
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </Link>
              )
            )}
          </p>
        )}
      </div>
      {aside}
    </section>
  );
}

/** /fund's blue square (FeaturedRfp): white on the site's blue, for whatever the page puts in it. */
export function HeroBlock({ children }: { readonly children: ReactNode }) {
  return <article className="bg-primary-500 p-5 text-white tablet:!p-7">{children}</article>;
}

/** The white bar along a HeroBlock's foot: its one action. */
export const HERO_BLOCK_BUTTON =
  'mt-5 flex h-12 w-full items-center justify-center gap-2 bg-white text-[16px] font-semibold text-primary-600 transition-colors hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary-500';

export interface HeroBlockFact {
  readonly label: string;
  readonly value: string;
  /** Opens outside the site. */
  readonly href?: string;
}

/** Facts in a HeroBlock: ruled rows from tablet, two by two on phones to stay short. */
export function HeroBlockFacts({ facts }: { readonly facts: readonly HeroBlockFact[] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-t border-white/20 pt-4 tablet:!block tablet:divide-y tablet:divide-white/20 tablet:border-b tablet:!pt-0">
      {facts.map((fact) => (
        <div
          key={fact.label}
          className="flex flex-col-reverse justify-end leading-5 tablet:!flex-row tablet:!items-baseline tablet:!justify-between tablet:!gap-4 tablet:!py-2"
        >
          <dt className="text-[12.5px] text-white/80 tablet:!text-[14px]">{fact.label}</dt>
          <dd className="text-[15px] font-semibold tablet:!text-right tablet:!text-[14px]">
            {fact.href ? (
              <a
                href={fact.href}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                {fact.value}
              </a>
            ) : (
              fact.value
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
