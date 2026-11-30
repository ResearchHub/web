'use client';

import { useId, useRef, useState, type ReactNode } from 'react';
import { Info, Loader2, Lock, PanelLeftClose, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/form/Checkbox';
import { useRecruitingFilterOptions } from '@/hooks/useRecruitingFilterOptions';
import {
  EMPTY_RECRUITING_FILTERS,
  RECRUITING_EXPERIENCE_RANGES,
  RECRUITING_PUBLISHED_WITHIN,
  RECRUITING_SECTORS,
  type RecruitingFilterKey,
  type RecruitingFilterOptions,
  type RecruitingFilters,
  type RecruitingPublishedWithin,
} from '@/types/recruiting';
import { cn } from '@/utils/styles';
import { PassOfferLink } from '../pass/PassOffer';
import { filterCountryName, regionMatching } from './countries';
import { FilterChip } from './FilterCombobox';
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
  /** `rail` beside the cards; `sheet` full screen on a phone. */
  readonly variant: 'rail' | 'sheet';
  /** Collapses the rail, or closes the sheet. */
  readonly onClose: () => void;
  /** After a successful Apply (the sheet closes then). */
  readonly onApplied?: () => void;
  /** Opens the chat with the cursor in its box: the role itself is changed there. */
  readonly onChangeInChat: () => void;
}

/**
 * The search as a column of rows: the role, which is changed in the chat,
 * then the five filters, always all listed. "Clear all" is at the top and
 * "Apply" at the bottom. Edits stay local until Apply. Without the pass the
 * filters in force show, read-only, with the way to the pass.
 */
export function FilterPanel({
  controller,
  variant,
  onClose,
  onApplied,
  onChangeInChat,
}: FilterPanelProps) {
  const { saved, draft, setDraft, dirty, fromBrief, editable, turnRunning, applying } = controller;
  const titleId = useId();
  const loaded = saved != null;
  const locked = loaded && !editable;
  const disabled = !loaded || locked || applying;
  const sheet = variant === 'sheet';
  // Region labels and country names: asked for only when there are countries to name.
  const { options } = useRecruitingFilterOptions(draft.countries.length > 0);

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

      {/* `relative` keeps the screen reader labels inside what scrolls. */}
      <div className="relative min-h-0 flex-1 divide-y divide-gray-200 overflow-y-auto">
        <div className="px-4 py-3">
          <h3 className="text-sm font-semibold text-gray-900">Role and skills</h3>
          {/* Outside the fieldset: the chat is there for a search whose filters are locked. */}
          <button type="button" onClick={onChangeInChat} className={PROMPT}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Change in chat
          </button>
        </div>

        {/* `fieldset disabled` turns off every control inside at once. */}
        <fieldset disabled={disabled} className="min-w-0 divide-y divide-gray-200">
          <legend className="sr-only">Search filters</legend>

          <FilterRow
            title="Locations"
            prompt="Countries or regions"
            help="Where they work now."
            fromBrief={briefKey('countries')}
            chips={countryChips(draft, setDraft, options)}
            disabled={disabled}
            onClear={() => setDraft((d) => ({ ...d, countries: [] }))}
          >
            <CountryPicker draft={draft} setDraft={setDraft} disabled={disabled} />
          </FilterRow>

          <FilterRow
            title="Institutions"
            prompt="Only at, or not from"
            help={INSTITUTIONS_HELP}
            fromBrief={briefKey('institutionsInclude') || briefKey('institutionsExclude')}
            chips={[
              ...institutionChips(draft, setDraft, 'institutionsInclude', ''),
              ...institutionChips(draft, setDraft, 'institutionsExclude', 'Not '),
            ]}
            disabled={disabled}
            onClear={() =>
              setDraft((d) => ({ ...d, institutionsInclude: [], institutionsExclude: [] }))
            }
          >
            <div className="space-y-3">
              <SubFilter label="Only at">
                <InstitutionPicker
                  draft={draft}
                  setDraft={setDraft}
                  disabled={disabled}
                  side="institutionsInclude"
                  label="Only at"
                />
              </SubFilter>
              <SubFilter label="Not from">
                <InstitutionPicker
                  draft={draft}
                  setDraft={setDraft}
                  disabled={disabled}
                  side="institutionsExclude"
                  label="Not from"
                />
              </SubFilter>
            </div>
          </FilterRow>

          <FilterRow
            title="Sector"
            prompt="Academia, industry or other"
            help={SECTOR_HELP}
            fromBrief={briefKey('sectors')}
            chips={RECRUITING_SECTORS.filter((sector) => draft.sectors.includes(sector)).map(
              (sector) => ({
                id: sector,
                label: SECTOR_LABELS[sector],
                onRemove: () =>
                  setDraft((d) => ({ ...d, sectors: toggled(d.sectors, sector, false) })),
              })
            )}
            disabled={disabled}
            onClear={() => setDraft((d) => ({ ...d, sectors: [] }))}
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
          </FilterRow>

          <FilterRow
            title="Research experience"
            prompt="Years since first paper"
            help={EXPERIENCE_HELP}
            fromBrief={briefKey('experience')}
            chips={RECRUITING_EXPERIENCE_RANGES.filter((range) =>
              draft.experience.includes(range)
            ).map((range) => ({
              id: range,
              label: experienceLabel(range),
              onRemove: () =>
                setDraft((d) => ({ ...d, experience: toggled(d.experience, range, false) })),
            }))}
            disabled={disabled}
            onClear={() => setDraft((d) => ({ ...d, experience: [] }))}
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
          </FilterRow>

          <FilterRow
            title="Last published"
            prompt="How recently they published"
            help={PUBLISHED_HELP}
            fromBrief={briefKey('publishedWithinYears')}
            chips={
              draft.publishedWithinYears == null
                ? []
                : [
                    {
                      id: 'published',
                      label: publishedLabel(draft.publishedWithinYears),
                      onRemove: () => setDraft((d) => ({ ...d, publishedWithinYears: null })),
                    },
                  ]
            }
            disabled={disabled}
            onClear={() => setDraft((d) => ({ ...d, publishedWithinYears: null }))}
          >
            <PublishedChoice
              value={draft.publishedWithinYears}
              onChange={(years) => setDraft((d) => ({ ...d, publishedWithinYears: years }))}
            />
          </FilterRow>
        </fieldset>
      </div>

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

type SetDraft = RecruitingFiltersController['setDraft'];

interface RowChip {
  readonly id: string;
  readonly label: string;
  readonly onRemove: () => void;
}

/** One chip per country, or a single one for a whole region. */
function countryChips(
  draft: RecruitingFilters,
  setDraft: SetDraft,
  options: RecruitingFilterOptions | null
): RowChip[] {
  const { countries } = draft;
  const region = options && regionMatching(countries, options.namedRegions);
  if (region && countries.length > 1) {
    return [
      {
        id: region.id,
        label: region.label,
        onRemove: () => setDraft((d) => ({ ...d, countries: [] })),
      },
    ];
  }
  return countries.map((code) => ({
    id: code,
    label: filterCountryName(code, options),
    onRemove: () =>
      setDraft((d) => ({ ...d, countries: d.countries.filter((item) => item !== code) })),
  }));
}

function institutionChips(
  draft: RecruitingFilters,
  setDraft: SetDraft,
  side: 'institutionsInclude' | 'institutionsExclude',
  prefix: string
): RowChip[] {
  return draft[side].map((institution) => ({
    id: `${side}-${institution.id}`,
    label: `${prefix}${institution.name}`,
    onRemove: () =>
      setDraft((d) => ({ ...d, [side]: d[side].filter((item) => item.id !== institution.id) })),
  }));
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

const PROMPT =
  '-ml-1 mt-0.5 flex items-center gap-1 rounded px-1 py-0.5 text-left text-sm text-gray-500 transition-colors hover:text-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:cursor-not-allowed disabled:text-gray-400';

const ROW_ACTION =
  'shrink-0 rounded text-xs text-gray-500 hover:text-gray-900 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:hidden';

/**
 * One filter: its name, what is set as chips, and a prompt that opens its
 * control in place. The open control shows what is set itself.
 */
function FilterRow({
  title,
  prompt,
  help,
  fromBrief,
  chips,
  disabled,
  onClear,
  children,
}: {
  readonly title: string;
  readonly prompt: string;
  readonly help: string;
  readonly fromBrief: boolean;
  readonly chips: readonly RowChip[];
  readonly disabled: boolean;
  readonly onClear: () => void;
  readonly children: ReactNode;
}) {
  const contentId = useId();
  const [open, setOpen] = useState(false);
  const rowRef = useRef<HTMLElement>(null);
  const promptRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef<HTMLButtonElement>(null);

  // The prompt goes when the control opens, and the control when it closes:
  // focus moves to what took its place.
  const show = (next: boolean) => {
    setOpen(next);
    requestAnimationFrame(() => {
      if (!next) {
        promptRef.current?.focus();
        return;
      }
      const content = contentRef.current;
      // Of the radios, the chosen one: it is the one a keyboard lands on.
      const field =
        content?.querySelector<HTMLElement>('input[type=radio]:checked') ??
        content?.querySelector<HTMLElement>('input:not(:disabled)');
      (field ?? doneRef.current)?.focus({ preventScroll: true });
      rowRef.current?.scrollIntoView({ block: 'nearest' });
    });
  };

  return (
    <section ref={rowRef} className="px-4 py-3">
      <div className="flex items-center gap-2">
        <h3 className="flex-1 text-sm font-semibold text-gray-900">{title}</h3>
        {fromBrief && <FromBriefBadge />}
        {open && chips.length > 0 && (
          <button type="button" onClick={onClear} className={ROW_ACTION}>
            Clear<span className="sr-only"> {title}</span>
          </button>
        )}
        {open && (
          <button
            ref={doneRef}
            type="button"
            onClick={() => show(false)}
            aria-expanded
            aria-controls={contentId}
            className={cn(ROW_ACTION, 'font-medium text-primary-700 hover:text-primary-700')}
          >
            Done<span className="sr-only"> with {title}</span>
          </button>
        )}
      </div>
      {open ? (
        <div id={contentId} ref={contentRef} className="pt-1">
          <p className="mb-2.5 text-xs leading-snug text-gray-500">{help}</p>
          {children}
        </div>
      ) : (
        <>
          {chips.length > 0 && (
            <ul
              className="mt-1.5 flex max-h-40 flex-wrap gap-1.5 overflow-y-auto"
              aria-label={title}
            >
              {chips.map((chip) => (
                <FilterChip
                  key={chip.id}
                  label={chip.label}
                  disabled={disabled}
                  onRemove={chip.onRemove}
                />
              ))}
            </ul>
          )}
          <button
            ref={promptRef}
            type="button"
            onClick={() => show(true)}
            aria-expanded={false}
            className={cn(PROMPT, chips.length > 0 && 'mt-1')}
          >
            <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="sr-only">{title}: </span>
            {prompt}
          </button>
        </>
      )}
    </section>
  );
}

function SubFilter({ label, children }: { readonly label: string; readonly children: ReactNode }) {
  return (
    <div>
      <p className="mb-1 text-xs font-medium text-gray-700">{label}</p>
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
