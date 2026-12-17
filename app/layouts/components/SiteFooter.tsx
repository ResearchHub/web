import Link from 'next/link';
import { FOOTER_LINKS } from './helpLinks';

const LINK_CLASS =
  'rounded-sm transition-colors hover:text-gray-900 focus-visible:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40';

/**
 * The last row of every page (PageLayout): the site's places, Peer review and
 * Journal among them, About, the legal pages and an email to us, then the
 * copyright. Centered, three links to a row on phones, and with room under it
 * for the help corner's ? (HelpCorner), so the ? never sits on a link.
 */
export function SiteFooter() {
  return (
    <footer className="border-t border-gray-200 bg-white">
      <div className="mx-auto flex max-w-[1320px] flex-col items-center gap-4 px-4 pb-[76px] pt-6 text-[13px] text-gray-500 tablet:!flex-row tablet:!flex-wrap tablet:!justify-center tablet:!gap-x-6 tablet:!px-8">
        <nav aria-label="Footer">
          <ul className="grid grid-cols-3 gap-x-6 gap-y-2 text-center tablet:!flex tablet:!flex-wrap tablet:!justify-center tablet:!gap-x-6">
            {FOOTER_LINKS.map(({ label, href }) => (
              <li key={label}>
                {href.startsWith('/') ? (
                  <Link href={href} className={LINK_CLASS}>
                    {label}
                  </Link>
                ) : (
                  <a href={href} className={LINK_CLASS}>
                    {label}
                  </a>
                )}
              </li>
            ))}
          </ul>
        </nav>
        <p className="text-gray-400">© {new Date().getFullYear()} ResearchHub</p>
      </div>
    </footer>
  );
}
