import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGoogleScholar, faOrcid } from '@fortawesome/free-brands-svg-icons';
import { cn } from '@/utils/styles';
import { CONNECT } from './content';

/** Each place a scientist's work can be loaded from, with its mark where there is one. */
const SOURCES = [
  { name: 'ORCID', icon: faOrcid, colour: 'text-orcid-500' },
  { name: 'Google Scholar', icon: faGoogleScholar, colour: 'text-[#4285F4]' },
  { name: 'OpenAlex', icon: null, colour: '' },
] as const;

/**
 * On a scientist's Match step: their papers can be loaded from where they
 * already are. Said as a sentence with the marks in it, not as buttons: there
 * is nothing to press here (ORCID is connected from the first screen).
 */
export function Connect({ className }: { readonly className?: string }) {
  return (
    <p className={cn('text-[13px] leading-relaxed', className)}>
      <span className="font-medium">{CONNECT.title}</span>{' '}
      {SOURCES.map(({ name, icon, colour }, i) => (
        <span key={name} className="whitespace-nowrap">
          {icon && (
            <FontAwesomeIcon
              icon={icon}
              aria-hidden
              className={cn('mr-1 h-3.5 w-3.5 -translate-y-px', colour)}
            />
          )}
          {name}
          {i < SOURCES.length - 2 ? ', ' : i === SOURCES.length - 2 ? ' or ' : '.'}
        </span>
      ))}
      <span className="mt-1 hidden text-navy/70 tablet:block">{CONNECT.text}</span>
    </p>
  );
}
