'use client';

import { useState, type ReactNode } from 'react';
import { ShieldCheck } from 'lucide-react';
import { PageLayout } from '@/app/layouts/PageLayout';
import { DashboardSection, SeeAllButton } from '@/components/Funding/dashboard/DashboardSection';
import { DISPLAY_FONT } from '@/components/Funding/dashboard/MyFundingHero';
import { Tabs } from '@/components/ui/Tabs';
import { useUser } from '@/contexts/UserContext';
import { AGENT_CLIENTS } from './agentClients';
import { TryAsking } from './TryAsking';

function AgentsHero({ tabs }: { readonly tabs: ReactNode }) {
  return (
    <section aria-label="Connect your AI agent" className="border-b border-gray-200 bg-gray-50">
      <div className="mx-auto max-w-[1012px] px-4 pt-10 tablet:!px-8 sm:pt-12">
        <div className="max-w-2xl">
          <h1
            className="text-4xl font-bold leading-[1.05] tracking-[-0.032em] text-navy sm:text-5xl"
            style={DISPLAY_FONT}
          >
            Use <span className="text-primary-500">ResearchHub</span> from your AI agent
          </h1>
          <p className="mt-4 text-lg text-gray-600">
            Find open funding and follow the research you fund, from Claude, ChatGPT and other AI
            agents.
          </p>
        </div>
        <div className="mt-8 sm:mt-10">{tabs}</div>
      </div>
    </section>
  );
}

/** How to connect an AI agent to ResearchHub's MCP server, one tab per agent. */
export function ConnectAgent() {
  const { user } = useUser();
  const [clientId, setClientId] = useState(AGENT_CLIENTS[0].id);
  const client = AGENT_CLIENTS.find((c) => c.id === clientId) ?? AGENT_CLIENTS[0];
  const { Setup } = client;

  const tabs = (
    <Tabs
      tabs={AGENT_CLIENTS.map(({ id, label }) => ({ id, label }))}
      activeTab={client.id}
      onTabChange={setClientId}
    />
  );

  return (
    <PageLayout contentWidth="narrow" rightSidebar={false} topBanner={<AgentsHero tabs={tabs} />}>
      <div className="space-y-12 pb-6 pt-4">
        <DashboardSection title={`Connect ResearchHub to ${client.name ?? client.label}`}>
          <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
            <Setup />
          </div>
        </DashboardSection>

        <TryAsking />

        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-xl bg-gray-50 px-4 py-3.5">
          <p className="flex items-start gap-2.5 text-sm text-gray-600">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
            Read-only: your agent can look things up, but it can’t spend RSC, fund, apply, post or
            change your account.
          </p>
          {user && <SeeAllButton href="/settings">Manage connected apps</SeeAllButton>}
        </div>
      </div>
    </PageLayout>
  );
}
