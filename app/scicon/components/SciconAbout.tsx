import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faXTwitter } from '@fortawesome/free-brands-svg-icons';
import { Mail } from 'lucide-react';
import { CONTACT_EMAIL } from '@/constants/concierge';
import { SCICON } from '@/constants/scicon';
import { SOCIAL_LINKS } from '@/app/layouts/components/helpLinks';

const X_URL = SOCIAL_LINKS.find(({ label }) => label === 'X')?.href;

/**
 * What SciCon is and who runs it, for the many who haven't heard of it, and
 * how to hear about the next one: our X account, or an email to us.
 */
export function SciconAbout() {
  return (
    <section className="border-t border-gray-100 bg-gray-50">
      <div className="mx-auto grid max-w-[1200px] gap-8 px-4 py-12 tablet:!px-8 tablet:!py-16 lg:!grid-cols-[minmax(0,1fr)_auto] lg:!items-end">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-semibold tracking-tight text-gray-900 tablet:!text-3xl">
            What is SciCon?
          </h2>
          <p className="mt-3 leading-relaxed text-gray-600">
            SciCon is {SCICON.host}’s conference on the scientific enterprise: how research is
            funded, reviewed, published and rewarded. It brings the people working on those
            questions into one room, from the heads of public funders to founders of new kinds of
            research institutes.
          </p>
        </div>
        <div className="flex flex-col gap-2 tablet:!flex-row">
          <a
            href={X_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-gray-900 px-5 text-sm font-medium text-white transition-colors hover:bg-gray-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-2"
          >
            <FontAwesomeIcon icon={faXTwitter} className="h-4 w-4" />
            Follow for the next SciCon
          </a>
          <a
            href={`mailto:${CONTACT_EMAIL}?subject=SciCon`}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 focus-visible:ring-offset-2"
          >
            <Mail className="h-4 w-4" aria-hidden />
            Email us
          </a>
        </div>
      </div>
    </section>
  );
}
