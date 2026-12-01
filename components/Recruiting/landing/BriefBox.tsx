'use client';

import { useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { LANDING_BRIEF_MAX_LENGTH, saveBrief } from '../briefHandoff';
import { useStartLink } from './LandingActions';
import { EXAMPLE_BRIEFS } from './landingData';

/**
 * A brief typed before signing in. It is kept for the tool, whose new-search
 * box opens with it, after sign-in and onboarding where they are needed.
 * Nothing is searched from here.
 */
export function BriefBox({ note }: { readonly note: string }) {
  const router = useRouter();
  const { href, onClick } = useStartLink();
  const [brief, setBrief] = useState('');
  const boxRef = useRef<HTMLTextAreaElement>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    saveBrief(brief);
    onClick();
    router.push(href);
  };

  const fillExample = (example: string) => {
    setBrief(example);
    boxRef.current?.focus();
  };

  return (
    <>
      <form
        onSubmit={submit}
        className="flex w-full max-w-[760px] flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 text-left shadow-[0_10px_30px_rgb(17_24_39/0.06)] focus-within:border-primary-500"
      >
        <label htmlFor="landing-brief" className="px-1 text-[13px] font-semibold text-gray-900">
          Describe the scientist you need
        </label>
        <textarea
          ref={boxRef}
          id="landing-brief"
          rows={3}
          value={brief}
          maxLength={LANDING_BRIEF_MAX_LENGTH}
          onChange={(event) => setBrief(event.target.value)}
          placeholder="e.g. Protein engineers with hands-on yeast display, 6 to 10 years of experience, in industry"
          className="w-full resize-none border-0 bg-transparent p-1 text-[17px] leading-normal text-gray-900 outline-none placeholder:text-gray-500 focus:ring-0"
        />
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3">
          <p className="px-1 text-[13px] text-gray-600">
            Have a job description? Attach it once you’re signed in.
          </p>
          <Button
            type="submit"
            className="ml-auto h-11 gap-2 rounded-[10px] bg-primary-600 px-5 text-[15px] font-semibold hover:bg-primary-700"
          >
            Find scientists
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </form>
      <p className="text-[13px] text-gray-600">{note}</p>
      <div className="w-full max-w-[760px] text-left">
        <p className="text-xs font-semibold uppercase tracking-[0.6px] text-gray-600">
          Try one of these
        </p>
        <ul className="mt-2.5 flex flex-wrap gap-2">
          {EXAMPLE_BRIEFS.map((example) => (
            <li key={example}>
              <button
                type="button"
                onClick={() => fillExample(example)}
                className="min-h-10 rounded-[20px] border border-gray-200 bg-white px-3.5 py-2 text-left text-sm text-gray-900 transition-colors hover:border-gray-300 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              >
                {example}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
