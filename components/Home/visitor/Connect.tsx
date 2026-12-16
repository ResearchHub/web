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

/** On a scientist's Match step: their papers can be loaded from where they already are. */
export function Connect({ className }: { readonly className?: string }) {
  return (
    <div className={cn('text-[13px]', className)}>
      <p className="font-medium">{CONNECT.title}</p>
      <ul className="mt-2 flex flex-wrap gap-1.5">
        {SOURCES.map(({ name, icon, colour }) => (
          <li
            key={name}
            className="flex h-8 items-center gap-1.5 border border-navy/15 px-2.5 font-medium"
          >
            {icon ? (
              <FontAwesomeIcon icon={icon} className={cn('h-3.5 w-3.5', colour)} />
            ) : (
              <span aria-hidden className="h-2.5 w-2.5 bg-navy" />
            )}
            {name}
          </li>
        ))}
      </ul>
      <p className="mt-2 hidden text-navy/70 tablet:block">{CONNECT.text}</p>
    </div>
  );
}
