'use client';

import { useMemo, useState } from 'react';
import { Info } from 'lucide-react';
import {
  INSTITUTION_QUERY_MIN,
  useInstitutionSearch,
  type InstitutionSearch,
} from '@/hooks/useInstitutionSearch';
import { useRecruitingFilterOptions } from '@/hooks/useRecruitingFilterOptions';
import {
  RECRUITING_MAX_INSTITUTIONS,
  type RecruitingCountry,
  type RecruitingFilters,
  type RecruitingInstitution,
  type RecruitingRegion,
} from '@/types/recruiting';
import { cn } from '@/utils/styles';
import { countryName } from '../personFormat';
import { filterCountryName, regionIncluded } from './countries';
import { FilterChip, FilterCombobox, type ComboboxOption } from './FilterCombobox';
import { addCountries, addInstitution } from './filterState';

interface PickerProps {
  readonly draft: RecruitingFilters;
  readonly setDraft: (update: (draft: RecruitingFilters) => RecruitingFilters) => void;
  readonly disabled: boolean;
}

const COUNTRY_MATCHES = 8;

type SetDraft = PickerProps['setDraft'];

/**
 * Countries not yet chosen whose name starts with the query (or whose code is
 * it), then those whose name contains it; a few at most.
 */
function countryMatches(
  countries: readonly RecruitingCountry[],
  chosen: readonly string[],
  query: string
): ComboboxOption[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];
  const starts: ComboboxOption[] = [];
  const contains: ComboboxOption[] = [];
  for (const country of countries) {
    if (chosen.includes(country.code)) continue;
    const label = country.name || countryName(country.code);
    const name = label.toLowerCase();
    const option = { id: country.code, label };
    if (name.startsWith(needle) || country.code.toLowerCase() === needle) starts.push(option);
    else if (name.includes(needle)) contains.push(option);
  }
  return [...starts, ...contains].slice(0, COUNTRY_MATCHES);
}

/**
 * Countries: region shortcuts that add a region's countries, a box to add
 * one by name, and the chosen countries as chips that can be taken out. The
 * countries and regions come from the filter options: until they load the
 * box waits and the shortcuts are hidden; if they fail, a line offers to ask
 * again. The chosen chips work throughout.
 */
export function CountryPicker({ draft, setDraft, disabled }: PickerProps) {
  const [query, setQuery] = useState('');
  const { status, options, retry } = useRecruitingFilterOptions();
  const chosen = draft.countries;

  const matches = useMemo<ComboboxOption[]>(
    () => countryMatches(options?.countries ?? [], chosen, query),
    [options, chosen, query]
  );

  return (
    <div className="space-y-2">
      {options != null && options.regions.length > 0 && (
        <RegionShortcuts
          regions={options.regions}
          chosen={chosen}
          disabled={disabled}
          setDraft={setDraft}
        />
      )}
      <FilterCombobox
        label="Add a country"
        query={query}
        onQueryChange={setQuery}
        options={matches}
        onPick={(option) =>
          setDraft((prev) => ({ ...prev, countries: addCountries(prev.countries, [option.id]) }))
        }
        placeholder="Add a country"
        disabled={disabled || options == null}
        emptyText="No country by that name"
      />
      {status === 'error' && <CountriesFailed onRetry={retry} />}
      {chosen.length > 0 && (
        <ul
          className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto"
          aria-label="Chosen countries"
        >
          {chosen.map((code) => (
            <FilterChip
              key={code}
              label={filterCountryName(code, options)}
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

/** The chips that add a region's countries; one already in the list shows as chosen. */
function RegionShortcuts({
  regions,
  chosen,
  disabled,
  setDraft,
}: {
  readonly regions: readonly RecruitingRegion[];
  readonly chosen: readonly string[];
  readonly disabled: boolean;
  readonly setDraft: SetDraft;
}) {
  return (
    // A fieldset is a group to assistive tech; min-w-0 undoes its min-content width.
    <fieldset className="flex min-w-0 flex-wrap gap-1.5" aria-label="Add a region">
      {regions.map((region) => {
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
  );
}

/** The countries could not be loaded: one line in the rail's note style, and a way to ask again. */
function CountriesFailed({ onRetry }: { readonly onRetry: () => void }) {
  return (
    <output className="flex items-start gap-1.5 text-xs text-red-600">
      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>
        Couldn’t load countries.{' '}
        <button
          type="button"
          onClick={onRetry}
          className="rounded font-medium text-primary-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
        >
          Try again
        </button>
      </span>
    </output>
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
  // The country names, if the countries picker has loaded them (this asks for nothing).
  const { options: filterOptions } = useRecruitingFilterOptions(false);

  const options = useMemo<ComboboxOption[]>(
    () =>
      search.results
        .filter((match) => !chosen.some((item) => item.id === match.id))
        .map((match) => ({
          id: match.id,
          label: match.name,
          detail: match.country ? filterCountryName(match.country, filterOptions) : undefined,
        })),
    [search.results, chosen, filterOptions]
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
