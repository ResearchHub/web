import Link from 'next/link';
import { cn } from '@/utils/styles';

const LINK =
  'rounded-sm transition-opacity hover:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-4';

const PAGES = [
  { label: 'RFPs', href: '/fund' },
  { label: 'Proposals', href: '/proposals' },
  { label: 'Agents', href: '/agents' },
  { label: 'About', href: '/about' },
  { label: 'Terms', href: '/tos' },
  { label: 'Privacy', href: '/privacy' },
] as const;

/** One line at the end of the page. */
export function Footer({ className }: { readonly className?: string }) {
  return (
    <footer
      className={cn(
        'flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-6 text-sm text-navy/70',
        className
      )}
    >
      <p>© {new Date().getFullYear()} ResearchHub</p>
      <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
        {PAGES.map(({ label, href }) => (
          <Link key={href} href={href} className={LINK}>
            {label}
          </Link>
        ))}
        <a href="mailto:hello@researchhub.com" className={LINK}>
          Contact
        </a>
      </nav>
    </footer>
  );
}
