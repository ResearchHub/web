'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sprout } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useAuthenticatedAction } from '@/contexts/AuthModalContext';

/**
 * The page's own strip under the site's top bar: its name and Start Earning.
 * It slides out from under the bar once the hero, with its own Start
 * earning, has scrolled by, so there is one prominent call at a time.
 */
export function EndowmentTopBar() {
  const router = useRouter();
  const { executeAuthenticatedAction } = useAuthenticatedAction();
  // True once the user has scrolled past the hero section.
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const hero = document.querySelector('.endowment-hero') as HTMLElement | null;
    if (!hero) return;

    const update = () => {
      const heroBottom = hero.offsetTop + hero.offsetHeight;
      setScrolled(window.scrollY >= heroBottom);
    };

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  const handleStartEarning = () => {
    executeAuthenticatedAction(() => {
      router.push('/researchcoin');
    });
  };

  return (
    <header
      className={`endowment-topbar${scrolled ? ' endowment-topbar-visible' : ''}`}
      aria-label="Endowment"
      aria-hidden={!scrolled}
    >
      <div className="endowment-topbar-inner">
        <span className="endowment-topbar-name">
          <Sprout className="h-4 w-4 shrink-0 text-[#16a34a]" strokeWidth={2} aria-hidden />
          <span className="truncate">
            <span className="hidden mobile:!inline">ResearchHub </span>Endowment
          </span>
        </span>

        <Button
          size="sm"
          onClick={handleStartEarning}
          tabIndex={scrolled ? 0 : -1}
          className="!rounded-[10px] !h-[36px] !px-4 !text-sm !font-semibold shrink-0 whitespace-nowrap
            bg-gradient-to-r from-[#3971FF] to-[#4A7FFF] hover:from-[#2C5EE8] hover:to-[#3971FF]
            text-white shadow-[0_6px_16px_-8px_rgba(57,113,255,0.55)]
            hover:shadow-[0_10px_22px_-8px_rgba(57,113,255,0.7)]"
        >
          Start Earning
        </Button>
      </div>

      <style jsx>{`
        .endowment-topbar {
          position: fixed;
          /* Under the site's top bar, which it slides out from under. */
          top: var(--top-bar-height);
          left: 0;
          right: 0;
          z-index: 40;
          background: rgba(255, 255, 255, 0.92);
          border-bottom: 1px solid #e5e7eb;
          backdrop-filter: saturate(140%) blur(10px);
          -webkit-backdrop-filter: saturate(140%) blur(10px);
          box-shadow: 0 6px 20px -16px rgba(13, 30, 80, 0.25);
          opacity: 0;
          transform: translateY(-100%);
          pointer-events: none;
          transition:
            opacity 0.25s ease,
            transform 0.25s ease;
        }
        .endowment-topbar-visible {
          opacity: 1;
          transform: translateY(0);
          pointer-events: auto;
        }
        .endowment-topbar-inner {
          max-width: 1320px;
          margin: 0 auto;
          padding: 8px 24px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
        }
        .endowment-topbar-name {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          min-width: 0;
          font-size: 15px;
          font-weight: 600;
          color: #0b1530;
          white-space: nowrap;
        }
        @media (max-width: 640px) {
          .endowment-topbar-inner {
            padding: 8px 16px;
          }
        }
      `}</style>
    </header>
  );
}
