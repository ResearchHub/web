'use client';

import { useEffect, useRef } from 'react';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import type { CellScene } from './cellBackdropScene';

interface CellBackdropProps {
  /** One still frame, for a reader who asked for less motion. */
  readonly still: boolean;
  readonly paused: boolean;
}

/**
 * Behind the hero: the search told with stem cells. Many drift in from the
 * left, most are lost on the way, and a few become neurons. Decoration only:
 * the 3D library loads after the page, on screens wide enough to show it, and
 * without WebGL the page keeps its plain ground.
 */
export function CellBackdrop({ still, paused }: CellBackdropProps) {
  const wide = useMediaQuery('(min-width: 768px)') ?? false;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<CellScene | null>(null);
  const pausedRef = useRef(paused);

  useEffect(() => {
    pausedRef.current = paused;
    sceneRef.current?.setPaused(paused);
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!wide || !canvas) return;
    let cancelled = false;
    let scene: CellScene | null = null;
    let observer: IntersectionObserver | null = null;

    const start = async () => {
      try {
        const { startCellScene } = await import('./cellBackdropScene');
        if (cancelled) return;
        scene = startCellScene(canvas, still);
        scene.setPaused(pausedRef.current);
        sceneRef.current = scene;
        observer = new IntersectionObserver(([entry]) => scene?.setVisible(entry.isIntersecting));
        observer.observe(canvas);
      } catch {
        // No WebGL, or the library did not load: the plain ground stays.
      }
    };
    void start();

    return () => {
      cancelled = true;
      observer?.disconnect();
      scene?.stop();
      sceneRef.current = null;
    };
  }, [wide, still]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[840px] overflow-hidden"
    >
      {/* A new canvas per scene: a disposed one cannot be drawn to again. */}
      <canvas
        key={`${wide}-${still}`}
        ref={canvasRef}
        className="absolute inset-0 block h-full w-full opacity-50"
      />
      {/* Keeps the words readable, and lets the scene run out into the page. */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_62%_at_28%_42%,rgb(249_250_251/0.94)_0%,rgb(249_250_251/0.8)_45%,rgb(249_250_251/0)_100%)]" />
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-gray-50" />
    </div>
  );
}
