'use client';

import { ResearcherProfileSettings } from '@/components/profile/ResearcherProfileSettings';
import { PageLayout } from '@/app/layouts/PageLayout';
import { PageHeader } from '@/components/ui/PageHeader';
import { ConnectedAppsSection } from './components/ConnectedAppsSection';
import { SecuritySection } from './components/SecuritySection';

export default function SettingsPage() {
  return (
    <PageLayout contentWidth="narrow">
      <div className="space-y-6">
        <PageHeader title="Settings" className="mb-0" />
        <ResearcherProfileSettings />
        <SecuritySection />
        <ConnectedAppsSection />
      </div>
    </PageLayout>
  );
}
