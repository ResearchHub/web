'use client';

import { type ReactNode, useRef, useState } from 'react';
import { Search as SearchIcon, X } from 'lucide-react';
import { SearchSuggestions } from './SearchSuggestions';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/Popover';
import { PHONE_CARD, PHONE_PANEL, PhoneScrim } from '@/components/ui/form/BaseMenu';
import { useSearchSuggestions } from '@/hooks/useSearchSuggestions';
import { useOpenSearchSuggestion } from '@/hooks/useOpenSearchSuggestion';
import type { EntityType } from '@/types/search';
import { cn } from '@/utils/styles';

const SEARCH_INDICES: EntityType[] = ['post', 'user'];

/**
 * Search on a phone: the top bar's search button opens a panel below it, like
 * the bar's menus beside it, with the field and each group of results in white
 * cards on grey, over a dimmed page. It leaves the page live, so a tap on the bar's next button
 * closes it and opens that one. Desktop opens `SearchModal` instead.
 */
export function SearchPopover({ trigger }: { readonly trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const { loading, suggestions, hasLocalSuggestions, clearSearchHistory } = useSearchSuggestions({
    query,
    indices: SEARCH_INDICES,
    includeLocalSuggestions: true,
  });
  const handleSelect = useOpenSearchSuggestion(() => setOpen(false));
  const hasResults = Boolean(query.trim()) || suggestions.length > 0;

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        // A fresh query each time it opens.
        if (!next) setQuery('');
      }}
    >
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      {open && <PhoneScrim />}
      <PopoverContent
        align="end"
        sideOffset={8}
        aria-label="Search"
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          inputRef.current?.focus();
        }}
        className={cn(
          PHONE_PANEL,
          'flex max-h-[var(--radix-popover-content-available-height)] flex-col'
        )}
      >
        <label className={cn(PHONE_CARD, 'flex h-11 shrink-0 items-center gap-2 px-3')}>
          <SearchIcon className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            enterKeyHint="search"
            aria-label="Search"
            placeholder="Search posts and people"
            className="h-full min-w-0 flex-1 bg-transparent text-base text-gray-900 placeholder:text-gray-400 focus:outline-none"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              className="-mr-1 rounded-full p-1 text-gray-400 hover:text-gray-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </label>
        <div className="mt-3 min-h-0 overflow-y-auto">
          {hasResults ? (
            <SearchSuggestions
              query={query}
              onSelect={handleSelect}
              displayMode="cards"
              loading={loading}
              suggestions={suggestions}
              hasLocalSuggestions={hasLocalSuggestions}
              clearSearchHistory={clearSearchHistory}
            />
          ) : (
            <p className="px-3 pb-1 text-sm text-gray-500">Find posts and people by name.</p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
