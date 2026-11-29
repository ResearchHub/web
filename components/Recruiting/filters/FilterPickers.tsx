'use client';

import { useMemo, useState } from 'react';
import {
  INSTITUTION_QUERY_MIN,
  useInstitutionSearch,
  type InstitutionSearch,
} from '@/hooks/useInstitutionSearch';
import {
  RECRUITING_MAX_INSTITUTIONS,
  type RecruitingFilters,
  type RecruitingInstitution,
} from '@/types/recruiting';
import { cn } from '@/utils/styles';
import { countryName } from '../personFormat';
import { countryOptions, REGION_SHORTCUTS, regionIncluded } from './countries';
import { FilterChip, FilterCombobox, type ComboboxOption } from './FilterCombobox';
import { addCountries, addInstitution } from './filterState';

interface PickerProps {
  readonly draft: RecruitingFilters;
  readonly setDraft: (update: (draft: RecruitingFilters) => RecruitingFilters) => void;
  readonly disabled: boolean;
}

const COUNTRY_MATCHES = 8;

/**
 * Countries: region shortcuts that add a region's countries, a box to add
 * one by name, and the chosen countries as chips that can be taken out.
 */
export function CountryPicker({ draft, setDraft, disabled }: PickerProps) {
  const [query, setQuery] = useState('');
  const chosen = draft.countries;

  const options = useMemo<ComboboxOption[]>(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return [];
    const starts: ComboboxOption[] = [];
    const contains: ComboboxOption[] = [];
    for (const country of countryOptions()) {
      if (chosen.includes(country.code)) continue;
      const name = country.name.toLowerCase();
      const option = { id: country.code, label: country.name };
      if (name.startsWith(needle) || country.code.toLowerCase() === needle) starts.push(option);
      else if (name.includes(needle)) contains.push(option);
    }
    return [...starts, ...contains].slice(0, COUNTRY_MATCHES);
  }, [query, chosen]);

  return (
    <div className="space-y-2">
      {/* A fieldset is a group to assistive tech; min-w-0 undoes its min-content width. */}
      <fieldset className="flex min-w-0 flex-wrap gap-1.5" aria-label="Add a region">
        {REGION_SHORTCUTS.map((region) => {
          const included = regionIncluded(region, chosen);
          return (
            <button
              key={region.id}
              type="button"
              disabled={disabled || included}
              onClick={() =>
                setDraft((prev) => ({
                  ...prev,
                  countries: addCountries(prev.countries, region.countries),
                }))
              }
              className={cn(
                'rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:cursor-not-allowed',
                included
                  ? 'border-primary-200 bg-primary-50 text-primary-700'
                  : 'border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-50'
              )}
              title={
                included ? `${region.label} is in the list` : `Add the ${region.label} countries`
              }
            >
              + {region.label}
            </button>
          );
        })}
      </fieldset>
      <FilterCombobox
        label="Add a country"
        query={query}
        onQueryChange={setQuery}
        options={options}
        onPick={(option) =>
          setDraft((prev) => ({ ...prev, countries: addCountries(prev.countries, [option.id]) }))
        }
        placeholder="Add a country"
        disabled={disabled}
        emptyText="No country by that name"
      />
      {chosen.length > 0 && (
        <ul
          className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto"
          aria-label="Chosen countries"
        >
          {chosen.map((code) => (
            <FilterChip
              key={code}
              label={countryName(code)}
              disabled={disabled}
              onRemove={() =>
                setDraft((prev) => ({
                  ...prev,
                  countries: prev.countries.filter((item) => item !== code),
                }))
              }
            />
          ))}
        </ul>
      )}
    </div>
  );
}

/** What the institution list says when it has no matches; null for nothing yet. */
function institutionEmptyText(query: string, search: InstitutionSearch): string | null {
  const length = query.trim().length;
  if (length > 0 && length < INSTITUTION_QUERY_MIN) return 'Type at least two letters';
  if (search.failed) return 'Couldn’t search institutions. Try again.';
  if (search.settled) return 'No institution by that name';
  return null;
}

interface InstitutionPickerProps extends PickerProps {
  readonly side: 'institutionsInclude' | 'institutionsExclude';
  readonly label: string;
}

/** One side of the institutions filter: search OpenAlex's institutions, add up to the cap. */
export function InstitutionPicker({
  draft,
  setDraft,
  disabled,
  side,
  label,
}: InstitutionPickerProps) {
  const [query, setQuery] = useState('');
  const chosen = draft[side];
  const full = chosen.length >= RECRUITING_MAX_INSTITUTIONS;
  const search = useInstitutionSearch(query, !disabled && !full);

  const options = useMemo<ComboboxOption[]>(
    () =>
      search.results
        .filter((match) => !chosen.some((item) => item.id === match.id))
        .map((match) => ({
          id: match.id,
          label: match.name,
          detail: match.country ? countryName(match.country) : undefined,
        })),
    [search.results, chosen]
  );

  const emptyText = institutionEmptyText(query, search);

  const remove = (institution: RecruitingInstitution) =>
    setDraft((prev) => ({
      ...prev,
      [side]: prev[side].filter((item) => item.id !== institution.id),
    }));

  return (
    <div className="space-y-1.5">
      <FilterCombobox
        label={label}
        query={query}
        onQueryChange={setQuery}
        options={options}
        onPick={(option) =>
          setDraft((prev) => addInstitution(prev, side, { id: option.id, name: option.label }))
        }
        placeholder={full ? `Up to ${RECRUITING_MAX_INSTITUTIONS}` : 'Search institutions'}
        disabled={disabled || full}
        loading={search.loading}
        emptyText={emptyText}
      />
      {chosen.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label={label}>
          {chosen.map((institution) => (
            <FilterChip
              key={institution.id}
              label={institution.name}
              disabled={disabled}
              onRemove={() => remove(institution)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
