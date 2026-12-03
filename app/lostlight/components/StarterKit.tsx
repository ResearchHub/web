import { ArrowUpRight } from 'lucide-react';
import { cn } from '@/utils/styles';
import { KIT, KIT_HEAD, KIT_LEAD } from '../data/content';
import { KitIcon } from './Icons';
import { Cited, Lead, Section, SectionHead } from './Parts';

const TILE = 'll-reveal ll-card flex h-full items-center gap-4 p-4 pr-5 tablet:p-5 tablet:pr-6';

/**
 * What the challenge gives every team to start from: the call's resources,
 * each a tile that opens it in a new tab. One still to come is shown
 * without a link. These are tools to work with, so they are the one place
 * the page sends a reader elsewhere.
 */
export function StarterKit() {
  return (
    <Section id="starter-kit" labelledBy="kit-title">
      <SectionHead id="kit-title" head={KIT_HEAD} />
      <Lead>
        <Cited text={KIT_LEAD} />
      </Lead>
      <ul className="mt-10 grid grid-cols-1 gap-4 tablet:mt-12 tablet:grid-cols-2 lg:grid-cols-3">
        {KIT.map((entry) => {
          const body = (
            <>
              <KitIcon id={entry.id} className="h-[60px] w-[60px] shrink-0" />
              <span className="min-w-0 flex-1">
                <span
                  className={cn(
                    'll-label block text-[11.5px]',
                    entry.url ? 'text-[var(--ll-mark)]' : 'text-[var(--ll-mute)]'
                  )}
                >
                  {entry.tag}
                </span>
                <span className="ll-display mt-0.5 block text-[17px] font-bold leading-[1.2]">
                  {entry.title}
                </span>
                {entry.by && (
                  <span className="mt-0.5 block text-[13px] text-[var(--ll-mute)]">{entry.by}</span>
                )}
              </span>
              {entry.url && (
                <ArrowUpRight
                  aria-hidden
                  className="h-5 w-5 shrink-0 text-[var(--ll-mute)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--ll-text)]"
                />
              )}
            </>
          );
          return (
            <li key={entry.id}>
              {entry.url ? (
                <a
                  href={entry.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    TILE,
                    'group transition-colors hover:bg-[var(--ll-ground-3)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ll-text)]'
                  )}
                >
                  {body}
                </a>
              ) : (
                <div className={cn(TILE, 'opacity-70')}>{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
