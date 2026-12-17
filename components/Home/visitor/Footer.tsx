import Link from 'next/link';
import { FOOTER_LINKS } from '@/app/layouts/components/helpLinks';
import { cn } from '@/utils/styles';

const LINK =
  'rounded-sm transition-opacity hover:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-4';

/**
 * One line at the end of the page: the footer every page has (FOOTER_LINKS),
 * Peer review and Journal among them, with room under it for the help
 * corner's ? (HelpCorner).
 */
export function Footer({ className }: { readonly className?: string }) {
  return (
    <footer
      className={cn(
        'flex flex-wrap items-center justify-between gap-x-8 gap-y-3 pb-[76px] pt-6 text-sm text-navy/70',
        className
      )}
    >
      <p>© {new Date().getFullYear()} ResearchHub</p>
      <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
        {FOOTER_LINKS.map(({ label, href }) =>
          href.startsWith('/') ? (
            <Link key={href} href={href} className={LINK}>
              {label}
            </Link>
          ) : (
            <a key={href} href={href} className={LINK}>
              {label}
            </a>
          )
        )}
      </nav>
    </footer>
  );
}
