'use client';

import { useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { Calendar, CheckCircle2, Mail, type LucideIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/Button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/Popover';
import { CONCIERGE, CONTACT_EMAIL } from '@/constants/concierge';
import { useUser } from '@/contexts/UserContext';
import { useFeedback } from '@/hooks/useFeedback';
import { ApiError } from '@/services/types';

/** As long as the API takes. */
const MAX_LENGTH = 5000;

// 16px on phones: iOS zooms the page into a field with smaller text.
const FIELD =
  'block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base text-gray-900 outline-none transition-colors placeholder:text-gray-500 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 tablet:!text-sm';

/**
 * The feedback box, opened by `trigger` with the cursor already in it: write,
 * send, done. Visitors can leave an email for a reply. Under it, the other
 * ways to reach us: a call or an email. Closing it keeps what's written.
 */
export function FeedbackPopover({
  trigger,
  side,
  align,
}: {
  readonly trigger: ReactNode;
  readonly side: 'top' | 'bottom';
  readonly align: 'start' | 'end';
}) {
  const { user, isLoading } = useUser();
  const { send, isSending } = useFeedback();
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [isSent, setIsSent] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!message.trim() || isSending) return;
    try {
      await send({ message: message.trim(), email: user ? '' : email.trim() });
      setMessage('');
      setIsSent(true);
    } catch (error) {
      toast.error(
        error instanceof ApiError && error.status === 400
          ? 'Please check your email address and try again.'
          : `We couldn’t send that. Try again, or email ${CONTACT_EMAIL}.`
      );
    }
  };

  const sendOnShortcut = (event: KeyboardEvent) => {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      formRef.current?.requestSubmit();
    }
  };

  return (
    // Each opening starts at the box, not at the last thank-you.
    <Popover onOpenChange={(open) => open && setIsSent(false)}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        side={side}
        align={align}
        aria-label="Feedback"
        className="w-[340px] p-0"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          messageRef.current?.focus();
        }}
      >
        {isSent ? (
          <div role="status" className="flex flex-col items-center px-4 pb-5 pt-6 text-center">
            <CheckCircle2 className="h-7 w-7 text-green-600" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold text-gray-900">Thank you</p>
            <p className="mt-0.5 text-sm text-gray-600">Your feedback is on its way to our team.</p>
            <Button variant="link" className="mt-3" onClick={() => setIsSent(false)}>
              Send more
            </Button>
          </div>
        ) : (
          <form ref={formRef} onSubmit={submit} onKeyDown={sendOnShortcut} className="p-4">
            <label htmlFor="feedback-message" className="text-sm font-semibold text-gray-900">
              Share your feedback
            </label>
            <textarea
              id="feedback-message"
              ref={messageRef}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              maxLength={MAX_LENGTH}
              rows={4}
              placeholder="What’s confusing, broken or missing?"
              className={`${FIELD} mt-2 resize-none`}
            />
            {!user && !isLoading && (
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                aria-label="Your email, if you’d like a reply"
                placeholder="Email, if you’d like a reply"
                autoComplete="email"
                className={`${FIELD} mt-2`}
              />
            )}
            <Button
              type="submit"
              variant="dark"
              size="md"
              disabled={!message.trim() || isSending}
              className="mt-3 w-full"
            >
              {isSending ? 'Sending…' : 'Send feedback'}
            </Button>
          </form>
        )}

        <div className="border-t border-gray-100 p-1.5">
          <ContactLink
            icon={Calendar}
            label="Talk to us"
            detail="15 min call"
            href={CONCIERGE.bookingUrl}
            newTab
          />
          <ContactLink
            icon={Mail}
            label="Email us"
            detail={CONTACT_EMAIL}
            href={`mailto:${CONTACT_EMAIL}`}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}

function ContactLink({
  icon: Icon,
  label,
  detail,
  href,
  newTab = false,
}: {
  readonly icon: LucideIcon;
  readonly label: string;
  readonly detail: string;
  readonly href: string;
  readonly newTab?: boolean;
}) {
  return (
    <a
      href={href}
      {...(newTab && { target: '_blank', rel: 'noopener noreferrer' })}
      className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-gray-900 outline-none transition-colors hover:bg-gray-50 focus-visible:bg-gray-50"
    >
      <Icon className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
      {label}
      <span className="ml-auto truncate text-[13px] text-gray-500">{detail}</span>
    </a>
  );
}
