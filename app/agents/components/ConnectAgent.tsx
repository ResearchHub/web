'use client';

import { useState, type ReactNode } from 'react';
import { ExternalLink } from 'lucide-react';
import { PageLayout } from '@/app/layouts/PageLayout';
import { COLUMN_CONTAINER } from '@/app/layouts/pageWidth';
import { DashboardSection, SeeAllButton } from '@/components/Funding/dashboard/DashboardSection';
import { DISPLAY_FONT } from '@/components/Funding/dashboard/MyFundingHero';
import { Tabs } from '@/components/ui/Tabs';
import { useUser } from '@/contexts/UserContext';
import { AGENT_CLIENTS } from './agentClients';
import { TryAsking } from './TryAsking';

const MCP_DOCS_URL = 'https://docs.researchhub.com/researchhub/product-features/mcp-server';

function AgentsHero({ tabs }: { readonly tabs: ReactNode }) {
  return (
    <section aria-label="Connect your AI agent" className="border-b border-gray-200 bg-gray-50">
      <div className={`${COLUMN_CONTAINER} pt-10 sm:pt-12`}>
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
    <PageLayout contentWidth="narrow" topBanner={<AgentsHero tabs={tabs} />}>
      <div className="space-y-12 pb-6 pt-4">
        <DashboardSection
          title={`Connect ResearchHub to ${client.name ?? client.label}`}
          action={user && <SeeAllButton href="/settings">Manage connected agents</SeeAllButton>}
        >
          <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
            <Setup />
            <p className="border-t border-gray-100 pt-4 text-sm text-gray-500">
              Trouble connecting?{' '}
              <a
                href={MCP_DOCS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-primary-600 hover:underline"
              >
                Read the docs
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </p>
          </div>
        </DashboardSection>

        <TryAsking />
      </div>
    </PageLayout>
  );
}
