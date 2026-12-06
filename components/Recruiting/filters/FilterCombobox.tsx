'use client';

import { useId, useState, type KeyboardEvent } from 'react';
import { Loader2, Search, X } from 'lucide-react';
import { cn } from '@/utils/styles';

export interface ComboboxOption {
  readonly id: string;
  readonly label: string;
  /** A second, quieter line (an institution's country, say). */
  readonly detail?: string;
}

interface FilterComboboxProps {
  readonly label: string;
  readonly query: string;
  readonly onQueryChange: (query: string) => void;
  /** Matches for the query; the caller filters them. */
  readonly options: readonly ComboboxOption[];
  readonly onPick: (option: ComboboxOption) => void;
  readonly placeholder: string;
  readonly disabled?: boolean;
  readonly loading?: boolean;
  /** Shown in the list when there are no options for a query; nothing when null. */
  readonly emptyText?: string | null;
}

/**
 * A text box that suggests as you type, for the filters' country and
 * institution pickers. Arrow keys move through the matches, Enter picks one,
 * Escape closes the list. Picking keeps focus in the box for the next.
 */
export function FilterCombobox({
  label,
  query,
  onQueryChange,
  options,
  onPick,
  placeholder,
  disabled = false,
  loading = false,
  emptyText = null,
}: FilterComboboxProps) {
  const listId = useId();
  const optionId = (index: number) => `${listId}-option-${index}`;
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [active, setActive] = useState(0);

  const hasQuery = query.trim() !== '';
  const open =
    focused &&
    !dismissed &&
    !disabled &&
    hasQuery &&
    (options.length > 0 || loading || emptyText != null);
  const activeIndex = Math.min(active, options.length - 1);

  const pick = (option: ComboboxOption) => {
    onPick(option);
    onQueryChange('');
    setActive(0);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (options.length === 0) return;
      event.preventDefault();
      setDismissed(false);
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((activeIndex + step + options.length) % options.length);
    } else if (event.key === 'Enter') {
      if (!open || options.length === 0) return;
      event.preventDefault();
      pick(options[Math.max(activeIndex, 0)]);
    } else if (event.key === 'Escape') {
      if (!open) return;
      // The box's list closes; the sheet or the person panel keep theirs.
      event.preventDefault();
      event.stopPropagation();
      setDismissed(true);
    }
  };

  return (
    <div className="relative">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400"
          aria-hidden="true"
        />
        <input
          type="text"
          role="combobox"
          aria-label={label}
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            open && options.length > 0 ? optionId(Math.max(activeIndex, 0)) : undefined
          }
          value={query}
          onChange={(event) => {
            onQueryChange(event.target.value);
            setDismissed(false);
            setActive(0);
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          autoComplete="off"
          className="h-8 w-full rounded-md border border-gray-300 bg-white pl-8 pr-7 text-sm text-gray-900 placeholder:text-gray-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-400"
        />
        {loading && hasQuery ? (
          <Loader2
            className="absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-gray-400"
            aria-hidden="true"
          />
        ) : (
          hasQuery &&
          !disabled && (
            <button
              type="button"
              aria-label="Clear"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onQueryChange('')}
              className="absolute right-1 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-gray-400 hover:text-gray-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )
        )}
      </div>
      {/* The listbox holds only options; a line about there being none sits beside it. */}
      <div
        className={cn(
          'absolute inset-x-0 top-full z-30 mt-1 max-h-60 overflow-y-auto rounded-lg border border-gray-200 bg-white py-1 shadow-lg',
          !open && 'hidden'
        )}
      >
        <ul id={listId} role="listbox" aria-label={label}>
          {options.map((option, index) => (
            <li
              key={option.id}
              id={optionId(index)}
              role="option"
              aria-selected={index === activeIndex}
              // Keeps focus in the box, so the list does not close before the click lands.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => pick(option)}
              // The box handles the keyboard; this covers a screen reader that sends keys to the option.
              onKeyDown={(event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                pick(option);
              }}
              onMouseEnter={() => setActive(index)}
              className={cn(
                'cursor-pointer px-3 py-1.5 text-sm text-gray-800',
                index === activeIndex && 'bg-gray-100'
              )}
            >
              <span className="block truncate">{option.label}</span>
              {option.detail && (
                <span className="block truncate text-xs text-gray-500">{option.detail}</span>
              )}
            </li>
          ))}
        </ul>
        {options.length === 0 && (
          <p className="px-3 py-1.5 text-sm text-gray-500">{loading ? 'Searching…' : emptyText}</p>
        )}
      </div>
    </div>
  );
}

/** A chosen value with a control to take it out. */
export function FilterChip({
  label,
  onRemove,
  disabled = false,
}: {
  readonly label: string;
  readonly onRemove: () => void;
  readonly disabled?: boolean;
}) {
  return (
    <li className="flex max-w-full items-center gap-0.5 rounded-full border border-gray-200 bg-gray-50 py-0.5 pl-2.5 pr-0.5 text-xs text-gray-800">
      <span className="truncate" title={label}>
        {label}
      </span>
      {!disabled && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${label}`}
          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-gray-500 hover:bg-gray-200 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
        >
          <X className="h-3 w-3" aria-hidden="true" />
        </button>
      )}
    </li>
  );
}
