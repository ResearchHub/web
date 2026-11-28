import 'cal-sans/index.css';
import { Metadata } from 'next';
import { buildOpenGraphMetadata } from '@/lib/metadata';
import { ConnectAgent } from './components/ConnectAgent';

export const metadata: Metadata = buildOpenGraphMetadata({
  title: 'Connect your AI agent',
  description:
    'Connect Claude, ChatGPT or another AI agent to ResearchHub to find open research funding and keep track of the research you fund.',
  url: '/agents',
});

export default function AgentsPage() {
  return <ConnectAgent />;
}
