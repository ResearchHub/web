import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { DAF_GRANT_PAYEE, DAF_SPONSORS, PAYMENT_FEES } from '@/components/Funding/lib/constants';
import { formatCurrency } from '@/utils/currency';
import { FundPanelMock } from './FundPanelMock';

/** The pictures' example: a real open call and a round gift. */
const EXAMPLE = {
  title: 'How does consciousness arise?',
  cover:
    'https://storage.prod.researchhub.com/uploads/posts/users/28851/d2f4044f-7eb3-472a-8bec-dd0b2ebf4594/consciousness-rfp-cover-card.png',
  giftUsd: 5000,
};

const usd = (amount: number) =>
  formatCurrency({ amount, showUSD: true, exchangeRate: 0, skipConversion: true });

/** What the donor's DAF is asked for: the gift plus the platform fee, as the Fund panel works it out. */
const GRANT_USD = EXAMPLE.giftUsd * (1 + PAYMENT_FEES.daf_grant / 100);

const FIDELITY = DAF_SPONSORS.FIDELITY_CHARITABLE;

const GRANT_ROWS = [
  { label: 'Charity', value: DAF_GRANT_PAYEE.name, mono: false },
  { label: 'EIN', value: DAF_GRANT_PAYEE.ein, mono: true },
  { label: 'Amount', value: usd(GRANT_USD), mono: true },
  { label: 'Purpose', value: 'ResearchHub Charitable Fund, your code', mono: false },
];

function Step({
  number,
  title,
  body,
  link,
  picture,
}: {
  readonly number: number;
  readonly title: string;
  readonly body: string;
  readonly link?: { readonly label: string; readonly href: string };
  readonly picture: ReactNode;
}) {
  return (
    <li className="flex flex-col gap-5 border-t-2 border-navy pt-5">
      <div className="flex items-start gap-4">
        <span className="font-mono text-[56px] font-semibold leading-[0.8] tracking-[-0.05em] text-primary-500 tabular-nums">
          {number}
        </span>
        <div className="flex flex-col gap-1.5">
          <h3 className="text-[22px] font-semibold leading-tight tracking-[-0.02em] text-navy">
            {title}
          </h3>
          <p className="text-[15px] leading-relaxed text-gray-600">{body}</p>
          {link && (
            <Link
              href={link.href}
              className="mt-1 flex items-center gap-1 self-start text-[15px] font-semibold text-primary-700 hover:underline"
            >
              {link.label}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
      <div className="flex aspect-[5/4] items-center justify-center bg-gray-50 p-6">{picture}</div>
    </li>
  );
}

/** A DAF gift in three steps, each with a big number and a picture of what the donor sees. */
export function GiveDafSteps() {
  return (
    <section id="daf" aria-labelledby="give-daf-title" className="flex scroll-mt-24 flex-col gap-7">
      <div className="flex flex-col gap-2">
        <h2
          id="give-daf-title"
          className="text-[32px] font-bold tracking-[-0.03em] text-navy tablet:!text-[40px]"
        >
          Giving from a DAF is quick
        </h2>
        <p className="text-lg text-gray-600">Just follow these steps.</p>
      </div>
      <ol className="grid gap-12 tablet:!grid-cols-3 tablet:!gap-8">
        <Step
          number={1}
          title="Pick research to fund"
          body="Find a project you'd like to support and tap Fund."
          link={{ label: 'Browse research', href: '/fund' }}
          picture={
            <div aria-hidden="true" className="w-full bg-white shadow-sm">
              <Image
                src={EXAMPLE.cover}
                alt=""
                width={616}
                height={220}
                className="aspect-[3/1] w-full object-cover"
              />
              <div className="flex flex-col gap-2.5 p-3.5">
                <span className="self-start border border-navy px-1.5 py-px text-[11px] font-semibold text-navy">
                  OPEN CALL
                </span>
                <span className="text-[15px] font-semibold leading-snug text-navy">
                  {EXAMPLE.title}
                </span>
                <span className="self-end bg-primary-500 px-3.5 py-1.5 text-[13px] font-semibold text-white ring-[3px] ring-amber-300 ring-offset-2">
                  Fund
                </span>
              </div>
            </div>
          }
        />
        <Step
          number={2}
          title="Choose Donor-advised fund"
          body="Enter an amount, then pick your DAF from the list."
          picture={<FundPanelMock amount={usd(EXAMPLE.giftUsd)} />}
        />
        <Step
          number={3}
          title="Send the grant from your DAF"
          body="Copy the details we show you into a grant request at your DAF. We email you when it arrives."
          picture={
            <div aria-hidden="true" className="flex w-full flex-col bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2.5 pb-3">
                {FIDELITY.logo && (
                  <img src={FIDELITY.logo} alt="" className="h-6 w-6 object-contain" />
                )}
                <span className="text-[13px] font-semibold text-navy">
                  In {FIDELITY.name}, recommend:
                </span>
              </div>
              {GRANT_ROWS.map((row) => (
                <div
                  key={row.label}
                  className="flex flex-col gap-0.5 border-t border-gray-100 py-2"
                >
                  <span className="text-[11px] text-gray-500">{row.label}</span>
                  <span
                    className={
                      row.mono
                        ? 'font-mono text-[13px] font-semibold tabular-nums text-navy'
                        : 'text-[13px] font-semibold text-navy'
                    }
                  >
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          }
        />
      </ol>
    </section>
  );
}
