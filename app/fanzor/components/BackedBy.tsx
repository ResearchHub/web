import Link from 'next/link';
import type { RfpView } from '../data/rfp';

/**
 * Who backs the call, above the headline: the RFP's funder with its picture,
 * linked to its ResearchHub profile. It shows only for a funder that put up
 * money of its own; a call with none, or one not loaded yet, has no line
 * here.
 */
export function BackedBy({ rfp }: { rfp: RfpView }) {
  const funder = rfp.funder;
  if (!funder || rfp.amountUsd <= 0) return null;
  const name = (
    <span className="flex flex-wrap items-baseline gap-x-1 text-left text-[13px] leading-tight tablet:text-[15px]">
      <span className="text-[var(--fz-soft)]">Backed by</span>
      <span className="font-semibold text-[var(--fz-text)]">{funder.name}</span>
    </span>
  );
  const row = (
    <>
      {funder.logoUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- a small logo from the API's storage
        <img
          src={funder.logoUrl}
          alt=""
          width={44}
          height={44}
          className="h-7 w-7 tablet:h-8 tablet:w-8 shrink-0 rounded-full bg-[var(--fz-ground-2)] object-cover ring-1 ring-[rgb(var(--fz-text-rgb)/0.28)]"
        />
      )}
      {name}
    </>
  );
  return (
    <div
      data-rfp-backed-by
      className="fz-rise mb-3 flex tablet:mb-5"
      style={{ '--i': 0 } as React.CSSProperties}
    >
      {funder.profileHref ? (
        <Link
          href={funder.profileHref}
          className="group inline-flex items-center gap-2 rounded-full transition-opacity hover:opacity-80"
        >
          {row}
        </Link>
      ) : (
        <div className="inline-flex items-center gap-2">{row}</div>
      )}
    </div>
  );
}
