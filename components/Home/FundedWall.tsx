'use client';

import Image from 'next/image';
import { fundedInstitutions } from '@/app/about/components/data/fundedInstitutions';
import { cn } from '@/utils/styles';
import { useFundedPeople } from './useFundedPeople';

/** Four rows on every screen: six across on a phone, eight from a tablet up. */
const PHONE = 24;
const WIDE = 32;

/**
 * The faces of scientists ResearchHub has funded, round as its uploader crops
 * them, four rows of them, then the universities it has funded researchers
 * at. Uncounted and unlinked on purpose: the faces say enough. The page puts
 * its own heading above it.
 */
export function FundedWall({ className }: { readonly className?: string }) {
  const { people, isLoading } = useFundedPeople();
  // Without any faces to show there is nothing to say: no empty wall.
  if (!isLoading && people.length === 0) return null;

  return (
    <div className={className}>
      <ul className="grid grid-cols-6 gap-3 tablet:grid-cols-8 tablet:gap-5">
        {isLoading
          ? Array.from({ length: WIDE }, (_, i) => (
              <li
                key={i}
                aria-hidden
                className={cn(
                  'aspect-square animate-pulse rounded-full bg-gray-100',
                  i >= PHONE && 'hidden tablet:block'
                )}
              />
            ))
          : people.slice(0, WIDE).map((person, i) => (
              <li
                key={person.id}
                title={person.name}
                className={cn(
                  'relative aspect-square overflow-hidden rounded-full bg-gray-100',
                  i >= PHONE && 'hidden tablet:block'
                )}
              >
                <Image
                  src={person.photo}
                  alt={person.name}
                  fill
                  sizes="(min-width: 768px) 12vw, 16vw"
                  className="object-cover"
                />
              </li>
            ))}
      </ul>

      <p className="mt-14 text-sm text-gray-500">Funding researchers at</p>
      <ul className="mt-5 flex flex-wrap items-center gap-x-7 gap-y-5 tablet:gap-x-10 tablet:gap-y-6">
        {fundedInstitutions.map((institution) => (
          <li
            key={institution.name}
            className="flex h-8 items-center tablet:h-10"
            title={institution.name}
          >
            <Image
              src={institution.src}
              alt={institution.name}
              width={140}
              height={40}
              className="h-6 w-auto max-w-[110px] object-contain opacity-60 grayscale tablet:h-8 tablet:max-w-[140px]"
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
