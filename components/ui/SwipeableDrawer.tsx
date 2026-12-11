'use client';

import { X as CloseIcon } from 'lucide-react';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/** As tall as the screen allows, with a strip of the page left above it so it reads as a sheet. */
export const FULL_DRAWER_HEIGHT = 'calc(100dvh - 2rem)';

interface SwipeableDrawerProps {
  /**
   * Controls whether the drawer is open or closed
   */
  isOpen: boolean;

  /**
   * Function to call when the drawer should close
   */
  onClose: () => void;

  /**
   * Height of the drawer
   * @default '50vh'
   */
  height?: string;

  /**
   * The most it grows to, for a drawer as tall as its content (`height="auto"`):
   * past it the content scrolls.
   */
  maxHeight?: string;

  /**
   * Content to display inside the drawer
   */
  children: React.ReactNode;

  /**
   * Optional header content that renders inside the swipeable zone.
   * Swiping down on this area will also close the drawer.
   */
  header?: React.ReactNode;

  /**
   * Whether to show the close button in the top-right corner
   * @default true
   */
  showCloseButton?: boolean;

  /**
   * Additional class names to apply to the drawer
   */
  className?: string;

  /**
   * Threshold for swipe distance to close the drawer
   * @default 50
   */
  swipeThreshold?: number;
}

/**
 * A swipeable drawer component that slides up from the bottom of the screen.
 * Designed for mobile views with touch interactions - users can swipe down to dismiss.
 */
export const SwipeableDrawer: React.FC<SwipeableDrawerProps> = ({
  isOpen,
  onClose,
  height = '50vh',
  maxHeight,
  children,
  header,
  showCloseButton = true,
  className = '',
  swipeThreshold = 50,
}) => {
  const [isMounted, setIsMounted] = useState(false);
  // False until the drawer has been drawn once below the screen. A drawer first
  // mounted already open would otherwise appear in place instead of sliding up.
  const [hasEntered, setHasEntered] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const touchStartY = useRef<number | null>(null);
  const dragY = useRef(0);

  // Mount only on client-side
  useEffect(() => {
    setIsMounted(true);

    // Lock body scroll when drawer is open
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  useLayoutEffect(() => {
    if (!isMounted || hasEntered) return;
    // Reading its size makes the browser place the drawer below the screen now,
    // so the change to open that follows is animated rather than drawn in place.
    drawerRef.current?.getBoundingClientRect();
    setHasEntered(true);
  }, [isMounted, hasEntered]);

  // While the finger is down the drawer follows it, with no transition. Clearing
  // the inline styles on release hands it back to the classes, which animate it
  // from where the finger left it: closed, or back up.
  const handleTouchStart = (e: React.TouchEvent): void => {
    touchStartY.current = e.targetTouches[0].clientY;
    dragY.current = 0;
  };

  const handleTouchMove = (e: React.TouchEvent): void => {
    const drawer = drawerRef.current;
    if (touchStartY.current === null || !drawer) return;
    dragY.current = Math.max(0, e.targetTouches[0].clientY - touchStartY.current);
    drawer.style.transition = 'none';
    drawer.style.transform = `translateY(${dragY.current}px)`;
  };

  const handleTouchEnd = (): void => {
    if (touchStartY.current === null) return;
    touchStartY.current = null;
    const drawer = drawerRef.current;
    if (drawer) {
      drawer.style.transition = '';
      drawer.style.transform = '';
    }
    if (dragY.current > swipeThreshold) onClose();
  };

  // A tap outside the drawer lands on the backdrop, which closes it. Not a
  // document-wide listener: a dialog opened from inside the drawer renders in
  // a portal outside it, and every tap in that dialog would close the drawer
  // (and the dialog with it).

  // Handle ESC key press
  useEffect(() => {
    const handleEscapeKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscapeKey);
    return () => {
      document.removeEventListener('keydown', handleEscapeKey);
    };
  }, [isOpen, onClose]);

  // If not mounted (client side), don't render anything
  if (!isMounted) return null;

  const isShown = isOpen && hasEntered;

  // Define drawer content
  const drawerContent = (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black/50 z-[1000] transition-opacity duration-300 ${
          isShown ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer */}
      <div
        ref={drawerRef}
        // A sheet's curve: fast off the mark, then a long settle.
        className={`fixed bottom-0 left-0 right-0 z-[1001] bg-white shadow-xl rounded-t-2xl transition-transform duration-[400ms] ease-[cubic-bezier(0.32,0.72,0,1)] flex flex-col ${
          isShown ? 'translate-y-0' : 'translate-y-full'
        } ${className}`}
        style={{ height, maxHeight }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {/* Swipeable header area - this section triggers swipe-to-close */}
        <div
          className="flex-shrink-0"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
        >
          {/* Drawer handle */}
          <div className="w-full flex justify-center pt-2 pb-2">
            <div className="w-10 h-1 bg-gray-300 rounded-full"></div>
          </div>
          {/* Optional header content inside swipe zone */}
          {header && <div className="px-4 pb-4">{header}</div>}
        </div>

        {showCloseButton && (
          <button
            onClick={onClose}
            className="absolute top-[18px] right-3 p-1.5 rounded-full hover:bg-gray-100"
            aria-label="Close drawer"
            type="button"
          >
            <CloseIcon className="h-6 w-6 text-gray-500" />
          </button>
        )}
        <div className="drawer-content flex-1 min-h-0 p-4 pt-2 overflow-y-auto flex flex-col">
          {children}
        </div>
      </div>
    </>
  );

  // Use createPortal to mount drawer to body
  return createPortal(drawerContent, document.body);
};
