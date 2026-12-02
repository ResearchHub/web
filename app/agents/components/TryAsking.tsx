'use client';

import type { ReactNode } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Activity, Check, Copy } from 'lucide-react';
import { DashboardSection } from '@/components/Funding/dashboard/DashboardSection';
import { FUNDING_KIND_ICON } from '@/components/Funding/fundingKind';
import { Icon } from '@/components/ui/icons';
import { useCopy } from './useCopy';

interface PromptGroup {
  title: string;
  icon: ReactNode;
  signIn: boolean;
  prompts: string[];
}

// The first two groups lead to the actions we want most: a funder creating an RFP and a
// scientist submitting a proposal. The other two cover the signed-in MCP tools,
// get_funding_overview and list_funding_activity.
const PROMPT_GROUPS: PromptGroup[] = [
  {
    title: 'For funders',
    icon: <FontAwesomeIcon icon={FUNDING_KIND_ICON.rfp} className="h-5 w-5" />,
    signIn: false,
    prompts: [
      'Based on what you know about me, ask me some questions, and come up with a science RFP that I might want to fund on ResearchHub.',
    ],
  },
  {
    title: 'For scientists',
    icon: <FontAwesomeIcon icon={FUNDING_KIND_ICON.proposal} className="h-5 w-5" />,
    signIn: false,
    prompts: [
      'Based on my research, look for open ResearchHub RFPs that match the kind of science I do and help me submit a proposal for one. If none match, help me draft a new RFP that I could apply to.',
    ],
  },
  {
    title: 'Your funding',
    icon: <Icon name="fund" size={20} color="currentColor" />,
    signIn: true,
    prompts: [
      "Summarize my ResearchHub funding: what I've given, what was matched, and which nonprofits I support.",
      'Which proposals and grants am I supporting on ResearchHub, and how much did I give to each? Include links.',
    ],
  },
  {
    title: 'Activity on your work',
    icon: <Activity className="h-5 w-5" />,
    signIn: true,
    prompts: [
      'What happened on the proposals I funded this week?',
      'Are there new peer reviews on my proposals?',
      "Summarize the latest author updates on proposals I've funded.",
    ],
  },
];

function PromptButton({ prompt }: { readonly prompt: string }) {
  const { copied, copy } = useCopy();

  return (
    <button
      type="button"
      onClick={() => copy(prompt)}
      className="group flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-gray-700 transition-colors hover:bg-gray-50"
    >
      <span className="sr-only">Copy prompt: </span>
      <span className="min-w-0 flex-1">“{prompt}”</span>
      <span
        aria-hidden="true"
        className="mt-0.5 shrink-0 text-gray-400 transition-colors group-hover:text-gray-700"
      >
        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
      </span>
    </button>
  );
}

/** Prompts to copy into an agent, grouped by what they need from ResearchHub. */
export function TryAsking() {
  return (
    <DashboardSection title="Try asking">
      <div className="grid gap-3 lg:grid-cols-2">
        {PROMPT_GROUPS.map((group) => (
          <div key={group.title} className="rounded-xl border border-gray-200 bg-white p-2">
            <div className="flex items-center gap-3 px-3 py-2">
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600"
              >
                {group.icon}
              </span>
              <div>
                <h3 className="text-[15px] font-semibold text-gray-900">{group.title}</h3>
                <p className="text-xs text-gray-500">
                  {group.signIn ? 'Sign-in required' : 'No account needed'}
                </p>
              </div>
            </div>
            <ul className="mt-1">
              {group.prompts.map((prompt) => (
                <li key={prompt}>
                  <PromptButton prompt={prompt} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </DashboardSection>
  );
}
