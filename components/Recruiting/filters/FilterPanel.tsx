'use client';

import { useId, type ReactNode } from 'react';
import { Info, Loader2, Lock, PanelLeftClose, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/form/Checkbox';
import {
  EMPTY_RECRUITING_FILTERS,
  RECRUITING_EXPERIENCE_RANGES,
  RECRUITING_PUBLISHED_WITHIN,
  RECRUITING_SECTORS,
  type RecruitingFilterKey,
  type RecruitingPublishedWithin,
} from '@/types/recruiting';
import { cn } from '@/utils/styles';
import { PassOfferLink } from '../pass/PassOffer';
import { CountryPicker, InstitutionPicker } from './FilterPickers';
import {
  EXPERIENCE_HELP,
  experienceLabel,
  hasFilters,
  INSTITUTIONS_HELP,
  PUBLISHED_HELP,
  publishedLabel,
  SECTOR_HELP,
  SECTOR_LABELS,
} from './filterFormat';
import { filterChanged, toggled } from './filterState';
import type { FilterNote, RecruitingFiltersController } from './useRecruitingFilters';

interface FilterPanelProps {
  readonly controller: RecruitingFiltersController;
  /** `rail` beside the table; `sheet` full screen on a phone. */
  readonly variant: 'rail' | 'sheet';
  /** Collapses the rail, or closes the sheet. */
  readonly onClose: () => void;
  /** After a successful Apply (the sheet closes then). */
  readonly onApplied?: () => void;
}

/**
 * The search's five filters, always all listed: "Clear all" at the top and
 * "Apply" at the bottom. Edits stay local until Apply. Without the pass the
 * filters in force show, read-only, with the way to the pass.
 */
export function FilterPanel({ controller, variant, onClose, onApplied }: FilterPanelProps) {
  const { saved, draft, setDraft, dirty, fromBrief, editable, turnRunning, applying } = controller;
  const titleId = useId();
  const loaded = saved != null;
  const locked = loaded && !editable;
  const disabled = !loaded || locked || applying;
  const sheet = variant === 'sheet';

  /** "From your brief" while the value is still the one the agent set. */
  const briefKey = (key: RecruitingFilterKey) =>
    saved != null && fromBrief.has(key) && !filterChanged(draft, saved, key);

  const onApply = async () => {
    if (await controller.apply()) onApplied?.();
  };

  const applyHint =
    loaded && !locked && turnRunning && dirty ? 'You can apply once the agent finishes.' : null;

  return (
    <div
      className="flex h-full min-h-0 flex-col bg-white"
      role={sheet ? undefined : 'region'}
      aria-labelledby={titleId}
    >
      <PanelHeader
        titleId={titleId}
        sheet={sheet}
        clearDisabled={disabled || !hasFilters(draft)}
        onClearAll={() => setDraft(() => EMPTY_RECRUITING_FILTERS)}
        onClose={onClose}
      />

      {locked && <LockedNote briefFilters={hasFilters(draft)} />}

      {/* `fieldset disabled` turns off every control inside at once. */}
      <fieldset
        disabled={disabled}
        className="min-h-0 flex-1 divide-y divide-gray-100 overflow-y-auto"
      >
        <legend className="sr-only">Search filters</legend>

        <FilterSection
          title="Location"
          help="Where they work now."
          fromBrief={briefKey('countries')}
          onClear={clearIf(draft.countries.length > 0, () =>
            setDraft((d) => ({ ...d, countries: [] }))
          )}
        >
          <CountryPicker draft={draft} setDraft={setDraft} disabled={disabled} />
        </FilterSection>

        <FilterSection
          title="Sector"
          help={SECTOR_HELP}
          fromBrief={briefKey('sectors')}
          onClear={clearIf(draft.sectors.length > 0, () =>
            setDraft((d) => ({ ...d, sectors: [] }))
          )}
        >
          <ChoiceList>
            {RECRUITING_SECTORS.map((sector) => (
              <CheckChoice
                key={sector}
                label={SECTOR_LABELS[sector]}
                checked={draft.sectors.includes(sector)}
                onChange={(on) =>
                  setDraft((d) => ({ ...d, sectors: toggled(d.sectors, sector, on) }))
                }
              />
            ))}
          </ChoiceList>
        </FilterSection>

        <FilterSection
          title="Institutions"
          help={INSTITUTIONS_HELP}
          fromBrief={false}
          onClear={clearIf(
            draft.institutionsInclude.length > 0 || draft.institutionsExclude.length > 0,
            () => setDraft((d) => ({ ...d, institutionsInclude: [], institutionsExclude: [] }))
          )}
        >
          <div className="space-y-3">
            <SubFilter label="Only at" fromBrief={briefKey('institutionsInclude')}>
              <InstitutionPicker
                draft={draft}
                setDraft={setDraft}
                disabled={disabled}
                side="institutionsInclude"
                label="Only at"
              />
            </SubFilter>
            <SubFilter label="Not from" fromBrief={briefKey('institutionsExclude')}>
              <InstitutionPicker
                draft={draft}
                setDraft={setDraft}
                disabled={disabled}
                side="institutionsExclude"
                label="Not from"
              />
            </SubFilter>
          </div>
        </FilterSection>

        <FilterSection
          title="Last published"
          help={PUBLISHED_HELP}
          fromBrief={briefKey('publishedWithinYears')}
          onClear={null}
        >
          <PublishedChoice
            value={draft.publishedWithinYears}
            onChange={(years) => setDraft((d) => ({ ...d, publishedWithinYears: years }))}
          />
        </FilterSection>

        <FilterSection
          title="Research experience"
          help={EXPERIENCE_HELP}
          fromBrief={briefKey('experience')}
          onClear={clearIf(draft.experience.length > 0, () =>
            setDraft((d) => ({ ...d, experience: [] }))
          )}
        >
          <ChoiceList>
            {RECRUITING_EXPERIENCE_RANGES.map((range) => (
              <CheckChoice
                key={range}
                label={experienceLabel(range)}
                checked={draft.experience.includes(range)}
                onChange={(on) =>
                  setDraft((d) => ({ ...d, experience: toggled(d.experience, range, on) }))
                }
              />
            ))}
          </ChoiceList>
        </FilterSection>
      </fieldset>

      <PanelFooter
        controller={controller}
        sheet={sheet}
        locked={locked}
        applyHint={applyHint}
        onApply={() => void onApply()}
      />
    </div>
  );
}

/** A section's "Clear", offered only while its filter is set. */
function clearIf(set: boolean, clear: () => void): (() => void) | null {
  return set ? clear : null;
}

function PanelHeader({
  titleId,
  sheet,
  clearDisabled,
  onClearAll,
  onClose,
}: {
  readonly titleId: string;
  readonly sheet: boolean;
  readonly clearDisabled: boolean;
  readonly onClearAll: () => void;
  readonly onClose: () => void;
}) {
  return (
    <div
      className={cn(
        'flex shrink-0 items-center gap-2 border-b border-gray-200 px-4',
        sheet ? 'h-12' : 'h-10'
      )}
    >
      <h2 id={titleId} className="flex-1 text-sm font-semibold text-gray-900">
        Filters
      </h2>
      <button
        type="button"
        onClick={onClearAll}
        disabled={clearDisabled}
        className="rounded px-1 text-xs font-medium text-primary-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:cursor-not-allowed disabled:text-gray-400 disabled:no-underline"
      >
        Clear all
      </button>
      <button
        type="button"
        onClick={onClose}
        aria-label={sheet ? 'Close filters' : 'Hide filters'}
        title={sheet ? 'Close' : 'Hide filters'}
        className="-mr-1.5 flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
      >
        {sheet ? (
          <X className="h-5 w-5" aria-hidden="true" />
        ) : (
          <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

/** Without the pass: what is locked, the way to the pass, and that the brief still counts. */
function LockedNote({ briefFilters }: { readonly briefFilters: boolean }) {
  return (
    <div className="shrink-0 border-b border-gray-200 bg-gray-50 px-4 py-2.5 text-xs text-gray-600">
      <p className="flex items-start gap-1.5">
        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gray-500" aria-hidden="true" />
        <span>
          Changing filters comes with the pass. <PassOfferLink />
        </span>
      </p>
      {briefFilters && (
        <p className="mt-1 pl-5">The agent applies hard requirements from your brief.</p>
      )}
    </div>
  );
}

const NOTE_TONE_CLASS: Record<FilterNote['tone'], string> = {
  error: 'text-red-600',
  warning: 'text-amber-800',
  info: 'text-gray-600',
};

/** The bottom bar: what the last Apply said, then Discard and Apply. */
function PanelFooter({
  controller,
  sheet,
  locked,
  applyHint,
  onApply,
}: {
  readonly controller: RecruitingFiltersController;
  readonly sheet: boolean;
  readonly locked: boolean;
  readonly applyHint: string | null;
  readonly onApply: () => void;
}) {
  const { dirty, editable, turnRunning, applying, note } = controller;
  return (
    <div
      className={cn(
        'shrink-0 space-y-2 border-t border-gray-200 bg-white px-4 py-3',
        sheet && 'pb-[max(0.75rem,env(safe-area-inset-bottom))]'
      )}
    >
      {note && (
        <p
          role={note.tone === 'info' ? 'status' : 'alert'}
          className={cn('flex items-start gap-1.5 text-xs', NOTE_TONE_CLASS[note.tone])}
        >
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {note.text}
        </p>
      )}
      {applyHint && <p className="text-xs text-gray-500">{applyHint}</p>}
      <div className="flex items-center gap-2">
        {dirty && !applying && (
          <Button variant="ghost" size="sm" onClick={controller.discard} className="px-2">
            Discard
          </Button>
        )}
        <Button
          size={sheet ? 'md' : 'sm'}
          onClick={onApply}
          disabled={!dirty || !editable || turnRunning || applying}
          className="flex-1 gap-1.5"
        >
          {applying ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            locked && <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {applying ? 'Applying…' : 'Apply'}
        </Button>
      </div>
    </div>
  );
}

function FilterSection({
  title,
  help,
  fromBrief,
  onClear,
  children,
}: {
  readonly title: string;
  readonly help?: string;
  readonly fromBrief: boolean;
  /** Null when the filter is not set. */
  readonly onClear: (() => void) | null;
  readonly children: ReactNode;
}) {
  return (
    <section className="px-4 py-3.5">
      <div className="mb-1 flex items-center gap-2">
        <h3 className="flex-1 text-xs font-semibold uppercase tracking-wide text-gray-600">
          {title}
        </h3>
        {fromBrief && <FromBriefBadge />}
        {onClear && (
          <button
            type="button"
            onClick={onClear}
            className="rounded text-xs text-gray-500 hover:text-gray-900 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            Clear
          </button>
        )}
      </div>
      {help && <p className="mb-2.5 text-xs leading-snug text-gray-500">{help}</p>}
      {children}
    </section>
  );
}

function SubFilter({
  label,
  fromBrief,
  children,
}: {
  readonly label: string;
  readonly fromBrief: boolean;
  readonly children: ReactNode;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center gap-2">
        <p className="flex-1 text-xs font-medium text-gray-700">{label}</p>
        {fromBrief && <FromBriefBadge />}
      </div>
      {children}
    </div>
  );
}

function FromBriefBadge() {
  return (
    <span
      className="shrink-0 rounded-full bg-primary-50 px-2 py-0.5 text-[11px] font-medium text-primary-700"
      title="The agent set this from what you asked for"
    >
      From your brief
    </span>
  );
}

function ChoiceList({ children }: { readonly children: ReactNode }) {
  return <div className="space-y-1.5">{children}</div>;
}

function CheckChoice({
  label,
  checked,
  onChange,
}: {
  readonly label: string;
  readonly checked: boolean;
  readonly onChange: (checked: boolean) => void;
}) {
  const id = useId();
  return (
    <Checkbox
      id={id}
      label={label}
      checked={checked}
      onCheckedChange={onChange}
      className="[&_label]:text-gray-800"
    />
  );
}

function PublishedChoice({
  value,
  onChange,
}: {
  readonly value: RecruitingPublishedWithin | null;
  readonly onChange: (years: RecruitingPublishedWithin | null) => void;
}) {
  const name = useId();
  const choices: { years: RecruitingPublishedWithin | null; label: string }[] = [
    { years: null, label: 'Any time' },
    ...RECRUITING_PUBLISHED_WITHIN.map((years) => ({ years, label: publishedLabel(years) })),
  ];
  return (
    <div role="radiogroup" aria-label="Last published" className="space-y-1.5">
      {choices.map((choice) => {
        const id = `${name}-${choice.years ?? 'any'}`;
        return (
          <div key={id} className="flex items-center gap-2">
            <input
              type="radio"
              id={id}
              name={name}
              checked={value === choice.years}
              onChange={() => onChange(choice.years)}
              className="h-4 w-4 cursor-pointer accent-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
            />
            <label htmlFor={id} className="cursor-pointer text-sm text-gray-800">
              {choice.label}
            </label>
          </div>
        );
      })}
    </div>
  );
}
