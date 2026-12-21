import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-hot-toast';
import { ApiError } from '@/services/types';
import { ResearcherProfileService } from '@/services/researcherProfile.service';
import type {
  OpenAlexAuthor,
  OpenAlexInstitution,
  OpenAlexCardChoice,
  OpenAlexOutcomes,
} from '@/types/researcherProfile';

/**
 * One owner per account surface. The workspace shares this state across turns.
 * An owner that outlives the account it loaded for names it (`accountId`), and
 * another account starts over.
 */
export function useResearcherProfile(enabled = true, accountId?: number) {
  const [authors, setAuthors] = useState<OpenAlexAuthor[]>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  // Keep new confirmations visible until the transcript is fetched again.
  const [confirmed, setConfirmed] = useState<Record<string, OpenAlexOutcomes>>({});

  const [loadedFor, setLoadedFor] = useState(accountId);
  if (loadedFor !== accountId) {
    setLoadedFor(accountId);
    setAuthors(undefined);
    setConfirmed({});
  }

  useEffect(() => {
    // Asked for once: turned off and on again, it keeps what it has.
    if (!enabled || authors) return;
    let active = true;
    setFailed(false);
    ResearcherProfileService.get().then(
      (result) => {
        if (active) setAuthors(result);
      },
      () => {
        if (active) setFailed(true);
      }
    );
    return () => {
      active = false;
    };
  }, [attempt, enabled, accountId, authors]);

  async function write(request: string[] | OpenAlexCardChoice) {
    if (pending.current || !authors) return false;
    pending.current = true;
    setSaving(true);
    try {
      const expectedIds = authors.map((author) => author.id);
      if (Array.isArray(request)) {
        const saved = await ResearcherProfileService.save(request, expectedIds);
        setAuthors(saved);
        toast.success(
          saved.length ? 'OpenAlex profile saved to your account' : 'OpenAlex profile disconnected'
        );
      } else {
        const result = await ResearcherProfileService.confirmCard(request, expectedIds);
        setAuthors(result.authors);
        const key = `${request.executionId}:${request.intent}`;
        setConfirmed((previous) => ({ ...previous, [key]: result.outcomes }));
      }
      return true;
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setAuthors(undefined);
        setAttempt((value) => value + 1);
        toast.error('Your linked records changed elsewhere. Review the latest list and try again.');
      } else {
        toast.error(
          error instanceof ApiError && error.status === 429
            ? 'Too many profile updates. Try again in a minute.'
            : 'Could not update your OpenAlex profile. Please try again.'
        );
      }
      return false;
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return {
    authors,
    failed,
    saving,
    save: (ids: string[]) => write(ids),
    confirmCard: (request: OpenAlexCardChoice) => write(request),
    confirmed,
    retry: () => setAttempt((value) => value + 1),
  };
}

/** Discard late replies when a query changes or the picker closes. */
function useLookup<T>(key: string, load: (value: string) => Promise<T>, delay = 0) {
  const [reply, setReply] = useState<{ key: string; data?: T; failed?: boolean }>();
  useEffect(() => {
    if (!key) return;
    let active = true;
    const timer = window.setTimeout(() => {
      load(key).then(
        (data) => {
          if (active) setReply({ key, data });
        },
        () => {
          if (active) setReply({ key, failed: true });
        }
      );
    }, delay);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [key, load, delay]);
  return key && reply?.key === key ? reply : undefined;
}

export function useOrcidSuggestion(connected: boolean) {
  return useLookup(connected ? 'connected' : '', ResearcherProfileService.orcidSuggestion);
}

export function useInstitutionFilter(initial: string) {
  const [typed, setTyped] = useState<string>();
  const [chosen, setChosen] = useState<OpenAlexInstitution>();
  const query = typed ?? initial;
  const lookup = useLookup(
    !chosen && query.trim().length >= 2 ? query.trim() : '',
    ResearcherProfileService.institutions,
    typed == null ? 0 : 300
  );
  // Only prefill a unique, exact match for the university on the account.
  const exact = lookup?.data?.filter(
    (item) => item.name.toLowerCase() === query.trim().toLowerCase()
  );
  const selected = chosen ?? (typed == null && exact?.length === 1 ? exact[0] : undefined);

  return {
    query,
    selected,
    lookup,
    edited: typed !== undefined,
    setQuery(value: string) {
      setChosen(undefined);
      setTyped(value);
    },
    choose(item: OpenAlexInstitution) {
      setChosen(item);
      setTyped(item.name);
    },
  };
}

export function useRecentPublications(id: string) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!ref.current || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  const reply = useLookup(visible ? id : '', ResearcherProfileService.publications, 150);
  return { ref, reply };
}

/** Mounted once per name and institution, so page state never crosses searches. */
export function useOpenAlexSearch(query: string, institutionId?: string) {
  const [matches, setMatches] = useState<OpenAlexAuthor[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setFailed(false);
    setLoading(true);
    const timer = window.setTimeout(
      () => {
        ResearcherProfileService.search(query, page, institutionId).then(
          (result) => {
            if (!active) return;
            setMatches((previous) => {
              const all = new Map(previous.map((author) => [author.id, author]));
              for (const match of result.matches) all.set(match.id, match);
              return Array.from(all.values());
            });
            setHasMore(result.hasMore);
            setLoading(false);
          },
          () => {
            if (active) {
              setFailed(true);
              setLoading(false);
            }
          }
        );
      },
      page === 1 ? 350 : 0
    );
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query, institutionId, page, attempt]);
  return {
    matches,
    loading,
    hasMore,
    failed,
    retry: () => setAttempt((value) => value + 1),
    more: () => setPage((value) => value + 1),
  };
}
