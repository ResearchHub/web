'use client';

import { useRef, useState } from 'react';
import { Dialog } from '@headlessui/react';
import { ArrowRight, X } from 'lucide-react';
import { BaseModal } from '@/components/ui/BaseModal';
import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/ui/Logo';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { cn } from '@/utils/styles';
import { WELCOME_STEPS, WelcomeBoard, WelcomeBoardHandle } from './WelcomeBoard';

interface WelcomeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * The first sign-in welcome card: how ResearchHub works in four animated steps
 * (Ask, Propose, Review, Fund). Wide screens get the steps as a list beside a 2 x 2
 * board of pictures; narrow ones get one row per step.
 */
export function WelcomeModal({ isOpen, onClose }: WelcomeModalProps) {
  const isWide = useMediaQuery('(min-width: 900px)') ?? false;
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)') ?? false;
  const [active, setActive] = useState(-1);
  const board = useRef<WelcomeBoardHandle>(null);
  const layout = isWide ? 'board' : 'rows';

  const title = (
    <Dialog.Title
      as="h2"
      className={cn(
        'max-w-[9.5em] font-semibold tracking-[-0.03em] text-navy',
        // Line height goes after the size: a font-size class resets it.
        isWide ? 'mb-[22px] mt-[18px] text-[38px]' : 'mb-4 mt-3 text-[29px]',
        'leading-[1.04]'
      )}
    >
      Here’s how <span className="text-primary-500">ResearchHub</span> works.
    </Dialog.Title>
  );
  const start = (
    <Button
      size="lg"
      onClick={onClose}
      className={cn('gap-2 rounded-full px-6', !isWide && 'w-full')}
    >
      Start exploring
      <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </Button>
  );
  const pictures = (
    <WelcomeBoard
      ref={board}
      layout={layout}
      reducedMotion={reducedMotion}
      active={active}
      onActiveChange={setActive}
    />
  );

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      showCloseButton={false}
      padding="p-0"
      className={cn(
        '!h-[100dvh] md:!h-auto md:!max-h-[calc(100dvh-2rem)] md:!rounded-2xl',
        isWide ? 'md:!max-w-[960px]' : 'md:!h-[min(820px,calc(100dvh-2rem))] md:!max-w-[430px]'
      )}
      contentClassName="flex flex-col"
    >
      <div
        className={cn(
          'flex min-h-full flex-1 flex-col',
          isWide ? 'px-10 pb-[34px] pt-[22px]' : 'px-5 pb-5 pt-3'
        )}
      >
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

        {isWide ? (
          <div className="grid grid-cols-[minmax(0,1fr)_492px] items-center gap-11">
            <div>
              {title}
              <ol className="flex flex-col gap-1">
                {WELCOME_STEPS.map((step, i) => (
                  <li
                    key={step.name}
                    className={cn(
                      'grid cursor-default grid-cols-[26px_1fr] items-baseline gap-2.5 rounded-[14px] border px-3.5 py-[11px] text-[16.5px] leading-[1.45] transition-colors duration-500',
                      active === i
                        ? 'border-primary-500/30 bg-primary-50 text-navy'
                        : 'border-transparent text-gray-600'
                    )}
                    onMouseEnter={() => board.current?.replay(i)}
                    onClick={() => board.current?.replay(i)}
                  >
                    <span
                      className={cn(
                        'text-[19px] font-bold tracking-[-0.02em] transition-colors duration-500',
                        active === i ? 'text-primary-500' : 'text-gray-400'
                      )}
                    >
                      {i + 1}
                    </span>
                    <span>
                      <b className="font-semibold text-navy">{step.name}.</b> {step.line}
                    </span>
                  </li>
                ))}
              </ol>
              <div className="mt-6 pl-3.5">{start}</div>
            </div>
            {pictures}
          </div>
        ) : (
          <>
            {title}
            {pictures}
            <div className="mt-auto flex-none pt-3.5">{start}</div>
          </>
        )}
      </div>
    </BaseModal>
  );
}
