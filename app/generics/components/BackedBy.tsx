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
    <span className="flex flex-col text-left leading-tight">
      <span className="text-[13.5px] text-[var(--gx-soft)]">Backed by</span>
      <span className="mt-0.5 text-[17px] font-semibold text-[var(--gx-text)]">{funder.name}</span>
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
          className="h-11 w-11 shrink-0 rounded-full bg-[var(--gx-ground-2)] object-cover ring-1 ring-[rgb(var(--gx-text-rgb)/0.28)]"
        />
      )}
      {name}
    </>
  );
  return (
    <div
      data-rfp-backed-by
      className="gx-rise mb-6 tablet:mb-8"
      style={{ '--i': 0 } as React.CSSProperties}
    >
      {funder.profileHref ? (
        <Link
          href={funder.profileHref}
          className="group inline-flex items-center gap-3 rounded-full transition-opacity hover:opacity-80"
        >
          {row}
        </Link>
      ) : (
        <div className="inline-flex items-center gap-3">{row}</div>
      )}
    </div>
  );
}
