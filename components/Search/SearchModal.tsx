'use client';

import { useState, useEffect, useRef } from 'react';
import { Search as SearchIcon, X, ArrowLeft } from 'lucide-react';
import { SearchSuggestions } from './SearchSuggestions';
import { useSearchSuggestions } from '@/hooks/useSearchSuggestions';
import { SearchSuggestion } from '@/types/search';
import type { EntityType } from '@/types/search';
import { useRouter } from 'next/navigation';
import { navigateToAuthorProfile } from '@/utils/navigation';
import { BaseModal } from '@/components/ui/BaseModal';
import { Button } from '@/components/ui/Button';
import { PHONE_CARD } from '@/components/ui/form/BaseMenu';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { cn } from '@/utils/styles';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SEARCH_INDICES: EntityType[] = ['post', 'user'];

export function SearchModal({ isOpen, onClose }: SearchModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(true);
  const router = useRouter();
  const isPhone = useMediaQuery('(max-width: 767px)') === true;

  // Get search suggestions
  const { loading, suggestions, hasLocalSuggestions, clearSearchHistory } = useSearchSuggestions({
    query,
    indices: SEARCH_INDICES,
    includeLocalSuggestions: true,
  });

  // Focus the input when modal opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 100);
    }
  }, [isOpen]);

  // Handle suggestion selection
  const handleSelect = (suggestion: SearchSuggestion) => {
    try {
      onClose(); // Close modal first

      // Navigate based on suggestion type
      if (suggestion.entityType === 'paper') {
        if (suggestion.contentType === 'preregistration' && suggestion.id) {
          router.push(`/proposal/${suggestion.id}/${suggestion.slug || ''}`);
        } else if (suggestion.contentType && suggestion.contentType !== 'paper' && suggestion.id) {
          router.push(`/post/${suggestion.id}`);
        } else {
          // Paper pages are retired.
          router.push('/');
        }
      } else if (suggestion.entityType === 'user' || suggestion.entityType === 'author') {
        navigateToAuthorProfile(suggestion.authorProfile.id);
      } else if (suggestion.entityType === 'post') {
        router.push(`/post/${suggestion.id}`);
      }
    } catch (error) {
      console.error('Error handling search suggestion selection:', error);
      router.push('/');
    }
  };

  // A fresh query each time the modal opens.
  useEffect(() => {
    if (!isOpen) setQuery('');
  }, [isOpen]);

  const headerAction = (
    <div className="flex items-center">
      {/* Back arrow - mobile only */}
      <div className="md:!hidden -ml-2">
        <Button onClick={onClose} variant="ghost" size="icon" aria-label="Go back">
          <ArrowLeft className="h-5 w-5 text-gray-600" />
        </Button>
      </div>
      <SearchIcon className="h-5 w-5 text-gray-600" />
    </div>
  );

  const hasResults = Boolean(query.trim()) || suggestions.length > 0;

  // Phones: a sheet at the top over the dimmed page, like the top bar's menus,
  // with the field and each group of results in white cards on grey. Tapping
  // the dimmed page below it closes it.
  if (isPhone) {
    return (
      <BaseModal
        isOpen={isOpen}
        onClose={onClose}
        showCloseButton={false}
        padding="p-0"
        initialFocus={inputRef}
        className="h-[100dvh] origin-top bg-transparent shadow-none"
        overlayClassName="bg-gray-900/30"
      >
        <div
          className="flex h-full flex-col p-2"
          onClick={(e) => e.target === e.currentTarget && onClose()}
        >
          <div className="flex max-h-full min-h-0 flex-col rounded-2xl bg-gray-100 p-2 shadow-2xl ring-1 ring-black/10">
            <div className="flex items-center gap-1">
              <label className={cn(PHONE_CARD, 'flex h-11 flex-1 items-center gap-2 px-3')}>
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
                  onFocus={() => setIsFocused(true)}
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
              <button
                type="button"
                onClick={onClose}
                className="px-2 text-sm font-medium text-gray-600 hover:text-gray-900"
              >
                Cancel
              </button>
            </div>
            <div className="mt-3 min-h-0 overflow-y-auto">
              {hasResults ? (
                <SearchSuggestions
                  query={query}
                  isFocused={isFocused}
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
          </div>
        </div>
      </BaseModal>
    );
  }

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title="Search"
      maxWidth="max-w-2xl"
      padding="p-0"
      headerAction={headerAction}
      initialFocus={inputRef}
      showCloseButton={true}
      className="md:!w-[600px] md:!min-h-[500px]"
    >
      {/* Search Input */}
      <div className="border-b border-gray-200 p-4">
        <div className="relative">
          <SearchIcon className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search posts and people..."
            className="h-12 w-full rounded-lg border border-gray-200 bg-white pl-10 pr-10 text-base focus:border-gray-400 focus:outline-none focus:ring-1 focus:ring-gray-400"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onClick={(e) => {
              (e.target as HTMLInputElement).select();
            }}
            onFocus={() => {
              setIsFocused(true);
              inputRef.current?.select();
            }}
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-gray-100"
            >
              <X className="h-4 w-4 text-gray-400" />
            </button>
          )}
        </div>
      </div>

      {/* Search Results */}
      <div className="flex-1 overflow-y-auto md:!max-h-96 md:!min-h-[300px] md:!flex-none">
        {hasResults ? (
          <SearchSuggestions
            query={query}
            isFocused={isFocused}
            onSelect={handleSelect}
            displayMode="inline"
            showSuggestionsOnFocus={true}
            loading={loading}
            suggestions={suggestions}
            hasLocalSuggestions={hasLocalSuggestions}
            clearSearchHistory={clearSearchHistory}
          />
        ) : (
          <div className="p-8 text-center text-gray-500">
            <SearchIcon className="h-12 w-12 mx-auto text-gray-300 mb-4" />
            <p className="text-lg font-medium mb-2">Search ResearchHub</p>
            <p className="text-sm">Find posts and people</p>
          </div>
        )}
      </div>
    </BaseModal>
  );
}
