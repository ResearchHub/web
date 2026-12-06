'use client';

import { Dialog } from '@headlessui/react';
import { ArrowRight, X } from 'lucide-react';
import { BaseModal } from '@/components/ui/BaseModal';
import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/ui/Logo';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { WelcomeBoard } from './WelcomeBoard';

interface WelcomeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * The first sign-in welcome card: how ResearchHub works in four animated steps
 * (Ask, Propose, Review, Fund), each a picture with its text beside it on alternating
 * sides. Full screen on a phone, a centred card on anything wider.
 */
export function WelcomeModal({ isOpen, onClose }: WelcomeModalProps) {
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)') ?? false;

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      showCloseButton={false}
      padding="p-0"
      className="!h-[100dvh] md:!h-auto md:!max-h-[calc(100dvh-2rem)] md:!max-w-[540px] md:!rounded-2xl"
      contentClassName="flex flex-col"
    >
      <div className="flex min-h-full flex-1 flex-col px-5 pb-5 pt-3 md:px-9 md:pb-8 md:pt-5">
        <div className="flex h-8 flex-none items-center justify-between">
          <Logo size={22} loading="eager" />
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="-mr-2.5 h-9 w-9 rounded-full text-gray-500 hover:text-gray-700"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Line height goes after the size: a font-size class resets it. */}
        <Dialog.Title
          as="h2"
          className="mb-[clamp(14px,2.6dvh,24px)] mt-3 flex-none text-[29px] font-semibold leading-[1.06] tracking-[-0.03em] text-navy md:mt-4 md:text-[32px] md:leading-[1.06]"
        >
          Here’s how <span className="text-primary-500">ResearchHub</span> works.
        </Dialog.Title>

        <WelcomeBoard reducedMotion={reducedMotion} />

        <div className="mt-auto flex-none pt-[clamp(14px,2.6dvh,24px)]">
          <Button size="lg" onClick={onClose} className="w-full gap-2 rounded-full px-6">
            Start exploring
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </BaseModal>
  );
}
