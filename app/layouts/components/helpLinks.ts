import { faXTwitter, faDiscord, faGithub, faLinkedin } from '@fortawesome/free-brands-svg-icons';

export const SOCIAL_LINKS = [
  { label: 'X', href: 'https://x.com/researchhub', icon: faXTwitter },
  { label: 'Discord', href: 'https://discord.com/invite/ZcCYgcnUp5', icon: faDiscord },
  { label: 'GitHub', href: 'https://github.com/ResearchHub', icon: faGithub },
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/company/researchhubtechnologies',
    icon: faLinkedin,
  },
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
  { label: 'About', href: '/about' },
  { label: 'Terms', href: '/tos' },
  { label: 'Privacy', href: '/privacy' },
];

export const CURRENCIES = ['USD', 'RSC'] as const;
