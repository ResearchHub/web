'use client';

import { Dialog } from '@headlessui/react';
import { BaseModal } from '@/components/ui/BaseModal';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { WelcomeStory } from './WelcomeStory';

interface WelcomeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * The first sign-in welcome card: how ResearchHub works, replayed through one real request
 * for proposals in three steps (Ask, Propose, Fund). Full screen on a phone, a wide card
 * on anything bigger.
 */
export function WelcomeModal({ isOpen, onClose }: WelcomeModalProps) {
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)') ?? false;

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      showCloseButton={false}
      padding="p-0"
      className="!h-[100dvh] md:!h-[min(668px,calc(100dvh-2rem))] md:!max-w-[1010px] md:!rounded-[22px]"
      contentClassName="flex flex-col md:!overflow-hidden"
    >
      <Dialog.Title className="sr-only">How ResearchHub works</Dialog.Title>
      <WelcomeStory reducedMotion={reducedMotion} onClose={onClose} />
    </BaseModal>
  );
}
