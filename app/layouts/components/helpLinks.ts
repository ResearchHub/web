import { faXTwitter, faDiscord, faGithub, faLinkedin } from '@fortawesome/free-brands-svg-icons';

/** "How it works" in Explore (SiteNav) and the workspace's help card (HelpMenuItems). */
export const DOCS_URL = 'https://docs.researchhub.com/';
/** "Report a problem" in the help card. */
export const SUPPORT_FORM_URL = 'https://airtable.com/appuhMJaf1kb3ic8e/pagYeh6cB9sgiTIgx/form';
/** Tyler's booking link, as on /give and the consciousness RFP. */
export const BOOKING_URL = 'https://cal.com/tyler-diorio/15min';
export const CONTACT_EMAIL = 'hello@researchhub.com';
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
 * The footer on every page (SiteFooter, the homepage's HomeFooter and the Square's Footer): the
 * site's places, Peer review and Journal among them, then About, the legal
 * pages and an email to us. Help is at the foot of Explore (SiteNav).
 */
export const FOOTER_LINKS = [
  { label: 'RFPs', href: '/fund' },
  { label: 'Proposals', href: '/proposals' },
  { label: 'Peer review', href: '/peer-review' },
  { label: 'Journal', href: '/journal' },
  { label: 'Token', href: '/token' },
  { label: 'Agents', href: '/agents' },
  ...ABOUT_LINKS,
  { label: 'Contact', href: `mailto:${CONTACT_EMAIL}` },
];

export const CURRENCIES = ['USD', 'RSC'] as const;
