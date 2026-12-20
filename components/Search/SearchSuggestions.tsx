import { type ReactNode, useState } from 'react';
import { FileText, History, Search, X, User, HelpCircle } from 'lucide-react';
import Icon from '@/components/ui/icons/Icon';
import { cn } from '@/utils/styles';
import { SearchSuggestion } from '@/types/search';
import { Avatar } from '@/components/ui/Avatar';
import { VerifiedBadge } from '@/components/ui/VerifiedBadge';
import { PHONE_CARD } from '@/components/ui/form/BaseMenu';

interface SearchSuggestionsProps {
  query: string;
  isFocused?: boolean;
  onSelect?: (suggestion: SearchSuggestion) => void;
  /** `cards`: the phone sheet's look, each group in its own white card on grey. */
  displayMode?: 'dropdown' | 'inline' | 'cards';
  showSuggestionsOnFocus?: boolean;
  loading?: boolean;
  suggestions?: SearchSuggestion[];
  hasLocalSuggestions?: boolean;
  clearSearchHistory?: () => void;
  /** Cap on rendered rows. Defaults to 7 (search modal results). */
  maxResults?: number;
  /** When false, omit the Recent / Clear all header (caller owns chrome). */
  showRecentHeader?: boolean;
}

// Maximum number of search results to display by default
const DEFAULT_MAX_RESULTS = 7;
// Maximum length for titles before truncating
const MAX_TITLE_LENGTH = 100;

// Helper function to truncate text
const truncateText = (text: string, maxLength: number) => {
  if (!text || text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};

export function SearchSuggestions({
  query,
  isFocused = true,
  onSelect,
  displayMode = 'dropdown',
  showSuggestionsOnFocus = true,
  loading = false,
  suggestions = [],
  hasLocalSuggestions = false,
  clearSearchHistory,
  maxResults = DEFAULT_MAX_RESULTS,
  showRecentHeader = true,
}: SearchSuggestionsProps) {
  const [erroredSuggestions, setErroredSuggestions] = useState<Set<string>>(new Set());

  // Only hide when explicitly not focused
  if (isFocused === false) {
    return null;
  }

  const handleSelect = (suggestion: SearchSuggestion) => {
    if (onSelect) {
      onSelect(suggestion);
    }
  };

  const renderSuggestion = (suggestion: SearchSuggestion) => {
    try {
      // Create a unique key based on entity type and identifier
      const suggestionId = suggestion.id || '';
      const suggestionDoi =
        suggestion.entityType === 'paper' && 'doi' in suggestion ? suggestion.doi : '';
      const contentType =
        suggestion.entityType === 'paper' && 'contentType' in suggestion
          ? suggestion.contentType
          : '';
      const suggestionKey = `${suggestion.entityType}-${contentType}-${suggestionId || suggestionDoi}`;

      // Skip rendering this suggestion if it previously caused an error
      if (erroredSuggestions.has(suggestionKey)) {
        return null;
      }

      const isPaperSuggestion = suggestion.entityType === 'paper';
      const isUserSuggestion =
        suggestion.entityType === 'user' || suggestion.entityType === 'author';
      const isPostSuggestion = suggestion.entityType === 'post';
      const isGrantPost = isPostSuggestion && suggestion?.documentType === 'GRANT';
      const isProposalRequest = isPostSuggestion && suggestion?.documentType === 'PREREGISTRATION';

      // Safely access nested properties
      const safeGetAuthorsList = () => {
        if (isPaperSuggestion && 'authors' in suggestion && Array.isArray(suggestion.authors)) {
          return (
            suggestion.authors.slice(0, 3).join(', ') +
            (suggestion.authors.length > 3 ? ', et al.' : '')
          );
        }
        return '';
      };

      const safeGetPublishedYear = () => {
        if (isPaperSuggestion && 'publishedDate' in suggestion && suggestion.publishedDate) {
          try {
            return ` • ${new Date(suggestion.publishedDate).getFullYear()}`;
          } catch (e) {
            return '';
          }
        }
        return '';
      };

      const safeGetHeadline = () => {
        if (isUserSuggestion && 'authorProfile' in suggestion) {
          return suggestion.authorProfile?.headline || 'User';
        }
        return 'User';
      };

      const isUserVerified = () => {
        if (isUserSuggestion) {
          return (
            suggestion.isVerified ||
            suggestion.authorProfile?.isVerified ||
            suggestion.authorProfile?.user?.isVerified
          );
        }
        return false;
      };

      // Get the smaller icon variant for dropdown mode
      const getSmallIcon = () => {
        if (suggestion.isRecent)
          return <History className="h-5 w-8 text-gray-400 mt-0.5 flex-shrink-0" />;
        if (isPaperSuggestion)
          return <FileText className="h-5 w-8 text-gray-500 mt-0.5 flex-shrink-0" />;
        if (isUserSuggestion) {
          const authorProfile = suggestion.authorProfile;
          return authorProfile?.profileImage ? (
            <Avatar
              src={authorProfile.profileImage}
              alt={suggestion.displayName}
              size="sm"
              className="mt-0.5 flex-shrink-0"
              authorId={authorProfile.id}
            />
          ) : (
            <User className="h-5 w-8 text-gray-500 mt-0.5 flex-shrink-0" />
          );
        }
        if (isGrantPost || isProposalRequest)
          return (
            <div style={{ padding: '6px' }} className="mt-0.5 flex-shrink-0">
              <Icon name="fund" size={20} className="text-gray-500" />
            </div>
          );
        if (isPostSuggestion)
          return <FileText className="h-5 w-8 text-gray-500 mt-0.5 flex-shrink-0" />;
        return <HelpCircle className="h-5 w-8 text-gray-500 mt-0.5 flex-shrink-0" />; // Default
      };

      if (displayMode === 'cards') {
        const kind = isUserSuggestion
          ? safeGetHeadline()
          : isGrantPost
            ? 'Request for Proposal'
            : isProposalRequest
              ? 'Proposal'
              : isPaperSuggestion
                ? `${safeGetAuthorsList()}${safeGetPublishedYear()}`
                : 'Post';
        return (
          <li key={suggestionKey}>
            <button
              type="button"
              className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-gray-50 active:bg-gray-100"
              onClick={() => handleSelect(suggestion)}
            >
              <span className="flex w-8 shrink-0 justify-center">{getSmallIcon()}</span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1">
                  <span className="truncate text-sm font-medium leading-tight text-gray-900">
                    {suggestion.displayName}
                  </span>
                  {isUserSuggestion && isUserVerified() && <VerifiedBadge size="sm" />}
                </span>
                {kind && (
                  <span className="mt-0.5 block truncate text-xs text-gray-500">{kind}</span>
                )}
              </span>
            </button>
          </li>
        );
      }

      if (displayMode === 'inline') {
        return (
          <li key={suggestionKey}>
            <div
              className="w-full px-4 py-3 hover:bg-gray-50 transition-colors duration-150 flex items-center gap-3 text-left group cursor-pointer border-l-2 border-transparent hover:border-l-gray-300"
              onClick={() => handleSelect(suggestion)}
            >
              <div className="flex-shrink-0">{getSmallIcon()}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1">
                  <h3 className="font-medium text-gray-900 text-sm leading-tight">
                    {truncateText(suggestion.displayName, MAX_TITLE_LENGTH)}
                  </h3>
                  {isUserSuggestion && isUserVerified() && <VerifiedBadge size="sm" />}
                </div>
                {isPaperSuggestion && (
                  <p className="mt-0.5 text-xs text-gray-500 line-clamp-1">
                    {safeGetAuthorsList()}
                    {safeGetPublishedYear()}
                  </p>
                )}
                {isUserSuggestion && (
                  <p className="mt-0.5 text-xs text-gray-500 line-clamp-1">{safeGetHeadline()}</p>
                )}
              </div>
            </div>
          </li>
        );
      }

      // For dropdown mode
      return (
        <li
          key={suggestionKey}
          className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
          onClick={() => handleSelect(suggestion)}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-start gap-3">
              {getSmallIcon()}
              <div>
                <div className="flex items-center gap-1">
                  <div className="font-medium text-sm">
                    {truncateText(suggestion.displayName, MAX_TITLE_LENGTH)}
                  </div>
                  {isUserSuggestion && isUserVerified() && <VerifiedBadge size="sm" />}
                </div>
                {isPaperSuggestion && (
                  <div className="text-xs text-gray-500">
                    {safeGetAuthorsList()}
                    {safeGetPublishedYear()}
                  </div>
                )}
                {isUserSuggestion && (
                  <div className="text-xs text-gray-500">{safeGetHeadline()}</div>
                )}
              </div>
            </div>
          </div>
        </li>
      );
    } catch (error) {
      // If rendering this suggestion causes an error, remember it and skip it next time
      console.error('Error rendering suggestion:', error, suggestion);

      try {
        const errorKey = `${suggestion.entityType}-${
          'contentType' in suggestion ? suggestion.contentType : ''
        }-${suggestion.id || ''}`;
        setErroredSuggestions((prev) => new Set([...prev, errorKey]));
      } catch (e) {
        // Last resort fallback
      }

      // Return null instead of crashing
      return null;
    }
  };

  // Filter out any suggestions that might cause rendering issues
  const safeSuggestions = suggestions
    .filter((suggestion) => {
      try {
        return suggestion && typeof suggestion === 'object' && 'entityType' in suggestion;
      } catch {
        return false;
      }
    })
    .slice(0, maxResults); // Limit to maximum number of results

  // Group suggestions by recent vs search results for inline mode
  const recentSuggestions = safeSuggestions.filter((s) => s.isRecent);
  const searchResults = safeSuggestions.filter((s) => !s.isRecent);

  if (displayMode === 'cards') {
    const people = searchResults.filter(
      (s) => s.entityType === 'user' || s.entityType === 'author'
    );
    const posts = searchResults.filter((s) => s.entityType !== 'user' && s.entityType !== 'author');
    return (
      <div className="space-y-3">
        {recentSuggestions.length > 0 && (
          <CardGroup
            label="Recent"
            action={
              !query &&
              clearSearchHistory && (
                <button
                  type="button"
                  onClick={clearSearchHistory}
                  className="text-xs font-medium text-gray-500 hover:text-gray-700"
                >
                  Clear
                </button>
              )
            }
          >
            {recentSuggestions.map(renderSuggestion)}
          </CardGroup>
        )}
        {query && people.length > 0 && (
          <CardGroup label="People">{people.map(renderSuggestion)}</CardGroup>
        )}
        {query && posts.length > 0 && (
          <CardGroup label="Posts">{posts.map(renderSuggestion)}</CardGroup>
        )}
        {query && safeSuggestions.length === 0 && (
          <p className="px-3 py-6 text-center text-sm text-gray-500">
            {loading ? 'Searching…' : `Nothing found for “${query}”`}
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        'w-full bg-white rounded-md',
        displayMode === 'dropdown' ? 'absolute z-50 mt-1 shadow-lg border border-gray-200' : ''
      )}
    >
      {/* Local suggestions section */}
      {showSuggestionsOnFocus && !query && hasLocalSuggestions && (
        <div>
          {showRecentHeader && (
            <div
              className={cn(
                'flex items-center justify-between px-4 py-3',
                displayMode === 'dropdown' ? 'border-b' : ''
              )}
            >
              <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                Recent
              </span>
              <button
                onClick={clearSearchHistory}
                className="text-xs text-gray-400 hover:text-gray-600 flex items-center gap-1"
              >
                <X className="h-3 w-3" />
                Clear all
              </button>
            </div>
          )}
          <ul className={displayMode === 'inline' ? '' : 'divide-y divide-gray-100 py-2'}>
            {safeSuggestions.map(renderSuggestion)}
          </ul>
        </div>
      )}

      {/* Search results sections */}
      {query && (
        <>
          {loading && safeSuggestions.length === 0 && (
            <div className="px-4 py-8 text-center text-gray-500">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-300 mx-auto mb-2"></div>
              <p className="text-sm">Searching...</p>
            </div>
          )}

          {!loading && safeSuggestions.length === 0 && (
            <div className="px-4 py-8 text-center text-gray-500">
              <Search className="h-8 w-8 mx-auto text-gray-300 mb-2" />
              <p className="text-sm">No results found</p>
              <p className="text-xs text-gray-400 mt-1">Try searching with different keywords</p>
            </div>
          )}

          {safeSuggestions.length > 0 && displayMode === 'inline' && (
            <>
              {/* Recent results section */}
              {recentSuggestions.length > 0 && (
                <div>
                  <div className="px-4 py-3 border-b border-gray-100">
                    <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                      Recent
                    </span>
                  </div>
                  <ul>{recentSuggestions.map(renderSuggestion)}</ul>
                </div>
              )}

              {/* Search results section */}
              {searchResults.length > 0 && (
                <div>
                  <div className="px-4 py-3 border-b border-gray-100">
                    <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                      Results
                    </span>
                  </div>
                  <ul>{searchResults.map(renderSuggestion)}</ul>
                </div>
              )}
            </>
          )}

          {safeSuggestions.length > 0 && displayMode === 'dropdown' && (
            <ul className="divide-y divide-gray-100 py-2">
              {safeSuggestions.map(renderSuggestion)}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

/** A labelled white card of rows, on the phone sheet's grey. */
function CardGroup({
  label,
  action,
  children,
}: {
  readonly label: string;
  readonly action?: ReactNode;
  readonly children: ReactNode;
}) {
  return (
    <section>
      <div className="flex items-center justify-between px-3 pb-1.5">
        <h3 className="text-xs font-medium text-gray-500">{label}</h3>
        {action}
      </div>
      <ul className={PHONE_CARD}>{children}</ul>
    </section>
  );
}
