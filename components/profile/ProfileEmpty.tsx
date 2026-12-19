'use client';

import type { ComponentType } from 'react';
import Link from 'next/link';
import { ArrowRight, FileText, MessageSquareText, Sprout } from 'lucide-react';
import { useFundingDrafting } from '@/components/Funding/useFundingDrafting';
import { useUser } from '@/contexts/UserContext';
import type { AuthorProfile } from '@/types/authorProfile';

/**
 * A profile with no funding, proposals, reviews or comments yet. The person
 * themself gets their first steps, each a door to the page that starts it;
 * everyone else gets a line on what will show here.
 */
export function ProfileEmpty({ author }: { readonly author: AuthorProfile }) {
  const { user } = useUser();
  const isOwnProfile = user?.authorProfile?.id === author.id;
  return isOwnProfile ? <FirstSteps /> : <NothingYet name={nameToUse(author)} />;
}

/** Their first name, or their full name when the first is only an initial (as on imported authors). */
export function nameToUse(author: AuthorProfile): string {
  const first = author.firstName?.trim() ?? '';
  return first.length > 2 && !first.endsWith('.') ? first : (author.fullName?.trim() ?? '');
}

function NothingYet({ name }: { readonly name: string }) {
  const doing = name
    ? `When ${name} funds research, writes a proposal or reviews one`
    : 'When they fund research, write a proposal or review one';
  return (
    <div className="rounded-2xl border border-dashed border-gray-200 px-6 py-10 text-center">
      <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-gray-50 text-gray-400">
        <Sprout className="h-5 w-5" aria-hidden="true" />
      </span>
      <h2 className="mt-3 text-base font-semibold text-navy">Nothing here yet</h2>
      <p className="mx-auto mt-1 max-w-[360px] text-sm leading-relaxed text-gray-500">
        {doing}, it shows up here.
      </p>
    </div>
  );
}

function FirstSteps() {
  const { startNew } = useFundingDrafting();
  return (
    <section aria-labelledby="profile-first-steps">
      <h2
        id="profile-first-steps"
        className="text-lg font-semibold tracking-tight text-navy tablet:!text-xl"
      >
        Start your profile
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-gray-600">
        What you fund, propose and review shows up here, with your totals beside your name.
      </p>
      <ul className="mt-4 grid gap-2.5 tablet:!grid-cols-3">
        <Step
          icon={Sprout}
          title="Fund research"
          detail="Back a proposal or an open RFP"
          href="/fund"
        />
        <Step
          icon={FileText}
          title="Write a proposal"
          detail="Draft it with AI, then ask for funding"
          onClick={() => startNew('need_funding')}
        />
        <Step
          icon={MessageSquareText}
          title="Review a proposal"
          detail="Read one and score it"
          href="/peer-review"
        />
      </ul>
    </section>
  );
}

/** One first step: a tile that links to where it starts, or starts it. */
function Step({
  icon: Icon,
  title,
  detail,
  href,
  onClick,
}: {
  readonly icon: ComponentType<{ className?: string }>;
  readonly title: string;
  readonly detail: string;
  readonly href?: string;
  readonly onClick?: () => void;
}) {
  // A row on a phone, a tile from tablet up, where the three sit side by side.
  const body = (
    <>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col tablet:!mt-3">
        <span className="flex items-center gap-1 text-[14.5px] font-semibold text-gray-900">
          {title}
          <ArrowRight
            className="h-3.5 w-3.5 text-gray-400 transition-transform group-hover:translate-x-0.5 group-hover:text-gray-700"
            aria-hidden="true"
          />
        </span>
        <span className="mt-0.5 text-[13px] leading-snug text-gray-500">{detail}</span>
      </span>
    </>
  );
  const className =
    'group flex h-full w-full items-center gap-3 rounded-xl border border-gray-200 px-3.5 py-3 text-left transition-colors hover:border-gray-300 hover:bg-gray-50 tablet:!flex-col tablet:!items-start tablet:!gap-0 tablet:!p-4';
  return (
    <li>
      {href ? (
        <Link href={href} className={className}>
          {body}
        </Link>
      ) : (
        <button type="button" onClick={onClick} className={className}>
          {body}
        </button>
      )}
    </li>
  );
}
