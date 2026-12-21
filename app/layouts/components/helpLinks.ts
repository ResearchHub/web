import { CONCIERGE } from '@/constants/concierge';
import { faXTwitter, faDiscord, faGithub, faLinkedin } from '@fortawesome/free-brands-svg-icons';

/** "How it works" in the workspace's help card (HelpMenuItems); Explore's opens the welcome card. */
export const DOCS_URL = 'https://docs.researchhub.com/';
/** "Report a problem" in the help card. */
export const SUPPORT_FORM_URL = 'https://airtable.com/appuhMJaf1kb3ic8e/pagYeh6cB9sgiTIgx/form';
/** A 15 minute call with Tyler (CONCIERGE), as on /give and the consciousness RFP. */
export const BOOKING_URL = CONCIERGE.bookingUrl;
export const DISCORD_URL = 'https://discord.com/invite/ZcCYgcnUp5';

export const SOCIAL_LINKS = [
  { label: 'X', href: 'https://x.com/researchhub', icon: faXTwitter },
  { label: 'Discord', href: DISCORD_URL, icon: faDiscord },
  { label: 'GitHub', href: 'https://github.com/ResearchHub', icon: faGithub },
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/company/researchhubtechnologies',
    icon: faLinkedin,
  },
];

/** About and the legal pages, at the foot of the help card. */
export const ABOUT_LINKS = [
  { label: 'About', href: '/about' },
  { label: 'Terms', href: '/tos' },
  { label: 'Privacy', href: '/privacy' },
];

/**
 * The footer's links (SiteFooter, on every page): the site's places as
 * Explore (SiteNav) lists them, then About and the legal pages. Our email
 * follows them there; help is at the foot of Explore.
 */
export const FOOTER_LINKS = [
  { label: 'Funding', href: '/fund' },
  { label: 'Peer review', href: '/peer-review' },
  { label: 'Journal', href: '/journal' },
  { label: 'Token', href: '/token' },
  { label: 'Agents', href: '/agents' },
  { label: 'Give', href: '/give' },
  { label: 'SciCon', href: '/scicon' },
  ...ABOUT_LINKS,
];

export const CURRENCIES = ['USD', 'RSC'] as const;
