import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faXTwitter, faLinkedin, faBluesky } from '@fortawesome/free-brands-svg-icons';
import { Link, Check } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { cn } from '@/utils/styles';
import { ShareAction, SHARE_CONFIGS } from '@/components/modals/ShareModal';
import AnalyticsService, { LogEvent, LogEventValue } from '@/services/analytics.service';

interface SocialShareButtonsProps {
  action: ShareAction;
  docTitle: string;
  url: string;
  showCopyButton?: boolean;
  /** Post text for every platform; defaults to the action's text built from the title. */
  text?: string;
  /** Tag shared links with UTM params; off to share `url` exactly as given. */
  addUtm?: boolean;
}

export function SocialShareButtons({
  action,
  docTitle,
  url,
  showCopyButton = false,
  text,
  addUtm = true,
}: SocialShareButtonsProps) {
  const config = SHARE_CONFIGS[action];
  const socialText = text ?? config.socialText(docTitle);
  const [copied, setCopied] = useState(false);

  const buildUrlWithUtm = (baseUrl: string, source: 'linkedin' | 'x' | 'bluesky') => {
    if (!addUtm) return baseUrl;
    try {
      const urlWithUtm = new URL(baseUrl, window.location.origin);
      urlWithUtm.searchParams.set('utm_source', source);
      urlWithUtm.searchParams.set('utm_medium', 'social_share');
      return urlWithUtm.toString();
    } catch (error) {
      console.error('Failed to construct URL with UTM params', error);
      return baseUrl;
    }
  };

  const twitterLink = `https://twitter.com/intent/tweet?text=${encodeURIComponent(socialText)}&url=${encodeURIComponent(buildUrlWithUtm(url, 'x'))}`;
  // share-offsite takes only a link; the feed composer also takes the post text.
  const linkedInUrl = buildUrlWithUtm(url, 'linkedin');
  const linkedInLink =
    text === undefined
      ? `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(linkedInUrl)}`
      : `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(text + ' ' + linkedInUrl)}`;
  const blueSkyLink = `https://bsky.app/intent/compose?text=${encodeURIComponent(`${socialText} ${buildUrlWithUtm(url, 'bluesky')}`)}`;

  const handleShare = (platform: 'linkedin' | 'x' | 'bluesky' | 'copy') => {
    let event: LogEventValue | null = null;
    let shareUrl: string | null = null;

    switch (platform) {
      case 'copy':
        event = LogEvent.CLICKED_SHARE_VIA_URL;
        break;
      case 'linkedin':
        event = LogEvent.CLICKED_SHARE_VIA_LINKEDIN;
        shareUrl = linkedInLink;
        break;
      case 'x':
        event = LogEvent.CLICKED_SHARE_VIA_X;
        shareUrl = twitterLink;
        break;
      case 'bluesky':
        event = LogEvent.CLICKED_SHARE_VIA_BLUESKY;
        shareUrl = blueSkyLink;
        break;
    }

    if (event) {
      AnalyticsService.logEvent(event, { action, docTitle, url });
    }

    if (shareUrl) {
      window.open(shareUrl, '_blank');
    } else if (platform === 'copy') {
      navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // A tile per place: the brand's mark on its colour, and its name.
  const targets: {
    key: 'linkedin' | 'x' | 'bluesky' | 'copy';
    label: string;
    icon: ReactNode;
    tone: string;
  }[] = [
    {
      key: 'x',
      label: 'X',
      icon: <FontAwesomeIcon icon={faXTwitter} className="h-4 w-4" />,
      tone: 'bg-black',
    },
    {
      key: 'linkedin',
      label: 'LinkedIn',
      icon: <FontAwesomeIcon icon={faLinkedin} className="h-4 w-4" />,
      tone: 'bg-[#0A66C2]',
    },
    {
      key: 'bluesky',
      label: 'Bluesky',
      icon: <FontAwesomeIcon icon={faBluesky} className="h-4 w-4" />,
      tone: 'bg-[#1185FE]',
    },
    ...(showCopyButton
      ? [
          {
            key: 'copy' as const,
            label: copied ? 'Copied' : 'Copy link',
            icon: copied ? <Check className="h-4 w-4" /> : <Link className="h-4 w-4" />,
            tone: 'bg-gray-700',
          },
        ]
      : []),
  ];

  return (
    <div className={cn('grid w-full gap-2', showCopyButton ? 'grid-cols-4' : 'grid-cols-3')}>
      {targets.map((target) => (
        <button
          key={target.key}
          type="button"
          onClick={() => handleShare(target.key)}
          className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-2 py-2.5 text-sm sm:flex-row sm:gap-2.5 sm:px-3 font-medium text-gray-800 transition-colors hover:border-gray-300 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
        >
          <span
            className={cn(
              'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white',
              target.tone
            )}
            aria-hidden="true"
          >
            {target.icon}
          </span>
          {target.label}
        </button>
      ))}
    </div>
  );
}

export default SocialShareButtons;
