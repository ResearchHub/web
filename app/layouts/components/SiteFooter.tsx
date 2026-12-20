import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { CONTACT_EMAIL } from '@/constants/concierge';
import { FOOTER_LINKS, SOCIAL_LINKS } from './helpLinks';

const LINK_CLASS =
  'rounded-sm transition-colors hover:text-gray-900 focus-visible:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40';

/**
 * The last row of every page, the same everywhere (PageLayout's pages, the
 * homepage, the Square, /token and the about pages): the site's places as
 * Explore lists them, About and the legal pages; then our email, our social
 * accounts and the copyright. Centered, three links to a row on phones.
 */
export function SiteFooter() {
  return (
    <footer className="border-t border-gray-200 bg-white">
      <div className="mx-auto flex max-w-[1320px] flex-col items-center gap-4 px-4 py-6 text-[13px] text-gray-500 tablet:!px-8">
        <nav aria-label="Footer">
          <ul className="grid grid-cols-3 gap-x-6 gap-y-2 text-center tablet:!flex tablet:!flex-wrap tablet:!justify-center tablet:!gap-x-6">
            {FOOTER_LINKS.map(({ label, href }) => (
              <li key={label}>
                <Link href={href} className={LINK_CLASS}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
          <a href={`mailto:${CONTACT_EMAIL}`} className={LINK_CLASS}>
            {CONTACT_EMAIL}
          </a>
          <ul className="flex items-center gap-4">
            {SOCIAL_LINKS.map(({ label, href, icon }) => (
              <li key={label} className="flex">
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`ResearchHub on ${label}`}
                  className="flex rounded-sm text-gray-400 transition-colors hover:text-gray-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40"
                >
                  <FontAwesomeIcon icon={icon} className="h-4 w-4" />
                </a>
              </li>
            ))}
          </ul>
          <p className="text-gray-400">© {new Date().getFullYear()} ResearchHub</p>
        </div>
      </div>
    </footer>
  );
}
