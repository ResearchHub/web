'use client';

import { useState, type ReactNode } from 'react';
import { Check, Link as LinkIcon, Mail, Share2 } from 'lucide-react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faLinkedin, faXTwitter } from '@fortawesome/free-brands-svg-icons';
import { Button } from '@/components/ui/Button';
import { PinnedFooter, type PinnedFooterContainer } from '@/components/ui/PinnedFooter';
import AnalyticsService, { LogEvent, type LogEventValue } from '@/services/analytics.service';
import { cn } from '@/utils/styles';

export interface ThankYouStep {
  icon: ReactNode;
  text: ReactNode;
}

export interface ThankYouShare {
  /** The page to share, absolute. */
  url: string;
  /** The post, ready to send; the funder can change it before it goes. */
  message: string;
  /** Logged with each share. */
  analytics: Record<string, unknown>;
}

interface FundingThankYouProps {
  headline: string;
  /** The line under the headline. */
  body?: ReactNode;
  /** The cover of what was funded, with the check on its corner. Without one, the check stands alone. */
  imageUrl?: string;
  /** The goal after this gift, when there is one. */
  progress?: { raisedUsd: number; goalUsd: number; funderCount?: number };
  /** What happens next, one line each. */
  steps?: ThankYouStep[];
  /** Asks the funder to bring the next one, with a message ready to post. */
  share?: ThankYouShare;
  onDone: () => void;
  footerContainer: PinnedFooterContainer;
  /** Phones lead with one Share button, which opens the phone's own share sheet. */
  isMobile: boolean;
}

const formatWholeUsd = (usd: number) =>
  `$${usd.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;

/**
 * The fund panel's last screen: thanks the funder, says what happens next, and asks them to bring
 * the next funder with a message ready to post.
 */
export function FundingThankYou({
  headline,
  body,
  imageUrl,
  progress,
  steps = [],
  share,
  onDone,
  footerContainer,
  isMobile,
}: Readonly<FundingThankYouProps>) {
  const [message, setMessage] = useState(share?.message ?? '');
  const [copied, setCopied] = useState(false);
  const canUseShareSheet =
    isMobile && typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const logShare = (event: LogEventValue, channel: string) => {
    if (!share) return;
    AnalyticsService.logEvent(event, { ...share.analytics, channel, from: 'fund_thank_you' });
  };

  const copyLink = async () => {
    if (!share) return;
    logShare(LogEvent.CLICKED_SHARE_VIA_URL, 'copy');
    try {
      await navigator.clipboard.writeText(`${message} ${share.url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy share link:', err);
    }
  };

  const openShare = (channel: 'x' | 'linkedin' | 'email') => {
    if (!share) return;
    const text = encodeURIComponent(message);
    const url = encodeURIComponent(share.url);
    if (channel === 'x') {
      logShare(LogEvent.CLICKED_SHARE_VIA_X, 'x');
      window.open(`https://twitter.com/intent/tweet?text=${text}&url=${url}`, '_blank');
    } else if (channel === 'linkedin') {
      logShare(LogEvent.CLICKED_SHARE_VIA_LINKEDIN, 'linkedin');
      window.open(
        `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(`${message} ${share.url}`)}`,
        '_blank'
      );
    } else {
      logShare(LogEvent.CLICKED_SHARE_VIA_EMAIL, 'email');
      window.location.href = `mailto:?subject=${encodeURIComponent('Research worth funding')}&body=${encodeURIComponent(`${message}\n\n${share.url}`)}`;
    }
  };

  const openShareSheet = async () => {
    if (!share) return;
    logShare(LogEvent.CLICKED_SHARE_VIA_URL, 'share_sheet');
    try {
      await navigator.share({ text: message, url: share.url });
    } catch {
      // Closing the share sheet rejects; nothing to do.
    }
  };

  const raisedShare = progress && progress.goalUsd > 0 ? progress.raisedUsd / progress.goalUsd : 0;

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-col gap-6">
        {imageUrl && !isMobile ? (
          <div className="relative mb-3">
            <img src={imageUrl} alt="" className="h-36 w-full rounded-xl object-cover" />
            <span className="absolute -bottom-5 left-4 flex h-12 w-12 items-center justify-center rounded-full border-4 border-white bg-green-600 text-white">
              <Check className="h-6 w-6" strokeWidth={3} aria-hidden="true" />
            </span>
          </div>
        ) : (
          <span className="flex h-14 w-14 items-center justify-center self-center rounded-full bg-green-600 text-white">
            <Check className="h-7 w-7" strokeWidth={3} aria-hidden="true" />
          </span>
        )}

        <div className={cn('flex flex-col gap-2', isMobile && 'items-center text-center')}>
          <h2 className="text-[26px] font-extrabold leading-tight tracking-tight text-gray-900 sm:text-[28px]">
            {headline}
          </h2>
          {body && <p className="text-[15px] leading-[22px] text-gray-600">{body}</p>}
          {progress && progress.goalUsd > 0 && (
            <div className="mt-1 w-full">
              <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-green-600"
                  style={{ width: `${Math.min(1, raisedShare) * 100}%`, minWidth: 8 }}
                />
              </div>
              <div className="mt-1.5 flex justify-between text-xs text-gray-600">
                <span>
                  <strong className="text-gray-900">{formatWholeUsd(progress.raisedUsd)}</strong> of{' '}
                  {formatWholeUsd(progress.goalUsd)}
                </span>
                {progress.funderCount != null && progress.funderCount > 0 && (
                  <span>
                    {progress.funderCount} {progress.funderCount === 1 ? 'funder' : 'funders'}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {steps.length > 0 && (
          <section className="flex flex-col gap-3">
            <h3 className="text-[13px] font-semibold text-gray-600">What happens next</h3>
            {steps.map((step, i) => (
              <div key={i} className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-900">
                  {step.icon}
                </span>
                <span className="pt-1.5 text-sm leading-5 text-gray-900">{step.text}</span>
              </div>
            ))}
          </section>
        )}

        {share && (
          <section className="flex flex-col gap-2.5 rounded-xl bg-primary-50/60 p-4">
            <h3 className="text-[15px] font-bold text-gray-900">Bring the next funder</h3>
            <textarea
              aria-label="Message to share"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={3}
              className="w-full resize-none rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-[13px] leading-[19px] text-gray-700 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            />
            {!canUseShareSheet && (
              <div className="flex gap-2">
                <Button type="button" className="h-11 flex-1 gap-2" onClick={copyLink}>
                  {copied ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <LinkIcon className="h-4 w-4" aria-hidden="true" />
                  )}
                  {copied ? 'Copied' : 'Copy link'}
                </Button>
                <Button
                  type="button"
                  variant="outlined"
                  className="h-11 w-11 shrink-0 bg-white p-0"
                  aria-label="Post on X"
                  onClick={() => openShare('x')}
                >
                  <FontAwesomeIcon icon={faXTwitter} className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="outlined"
                  className="h-11 w-11 shrink-0 bg-white p-0"
                  aria-label="Post on LinkedIn"
                  onClick={() => openShare('linkedin')}
                >
                  <FontAwesomeIcon icon={faLinkedin} className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="outlined"
                  className="h-11 w-11 shrink-0 bg-white p-0"
                  aria-label="Send by email"
                  onClick={() => openShare('email')}
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            )}
          </section>
        )}
      </div>

      <PinnedFooter container={footerContainer} className="space-y-2">
        {canUseShareSheet && share ? (
          <>
            <Button type="button" className="h-12 w-full gap-2 text-base" onClick={openShareSheet}>
              <Share2 className="h-4 w-4" aria-hidden="true" />
              Share
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="h-11 w-full text-base font-semibold"
              onClick={onDone}
            >
              Done
            </Button>
          </>
        ) : (
          <Button
            type="button"
            variant={share ? 'outlined' : 'default'}
            className="h-12 w-full text-base"
            onClick={onDone}
          >
            Done
          </Button>
        )}
      </PinnedFooter>
    </div>
  );
}
