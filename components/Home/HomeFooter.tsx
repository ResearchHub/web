import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { LEGAL_LINKS, RESOURCE_LINKS, SOCIAL_LINKS } from '@/app/layouts/components/helpLinks';
import { cn } from '@/utils/styles';
import { CLOSING_GROUND } from './HomeClosingBand';

const SITE = 'https://www.researchhub.com';

// The pages the ☰ menu's Help & resources links to, in its order, then the
// legal ones. The site's own
// open in the app, Docs and Support in a new tab.
const FOOTER_LINKS = [
  { label: 'What’s new', href: '/changelog' },
  { label: 'AI Agents', href: '/agents' },
  { label: 'Endowment', href: '/endowment' },
  ...RESOURCE_LINKS,
  ...LEGAL_LINKS,
].map(({ label, href }) => ({
  label,
  href: href.startsWith(SITE) ? href.slice(SITE.length) : href,
}));

const LINK_CLASS =
  'rounded-sm transition-colors hover:text-white focus-visible:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60';

/**
 * The homepage's last row, on the closing band's dark ground and as wide as
 * the page's content: Help & resources (What’s new, AI Agents, Endowment,
 * Docs, Support, About), Terms and Privacy, wrapping in two lines on phones, then
 * ResearchHub's social accounts and the copyright.
 */
export function HomeFooter() {
  return (
    <footer className={CLOSING_GROUND}>
      <div className="mx-auto max-w-[1320px] px-4 tablet:!px-8">
        <div className="flex flex-col items-center gap-3 border-t border-white/10 py-5 text-[13px] text-white/55 tablet:!flex-row tablet:!justify-between tablet:gap-4 tablet:py-6">
          <nav aria-label="Footer">
            <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 tablet:gap-x-6 tablet:gap-y-2">
              {FOOTER_LINKS.map(({ label, href }) => (
                <li key={label}>
                  {href.startsWith('/') ? (
                    <Link href={href} className={LINK_CLASS}>
                      {label}
                    </Link>
                  ) : (
                    <a href={href} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
                      {label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex items-center gap-5">
            <ul className="flex items-center gap-4">
              {SOCIAL_LINKS.map(({ label, href, icon }) => (
                <li key={label} className="flex">
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className={cn(LINK_CLASS, 'flex')}
                  >
                    <FontAwesomeIcon icon={icon} className="h-4 w-4" />
                  </a>
                </li>
              ))}
            </ul>
            <p className="text-white/40">© {new Date().getFullYear()} ResearchHub</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
