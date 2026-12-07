'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/utils/styles';
import {
  BACKDROP_MAX_PIXEL_RATIO,
  BACKDROP_SHADERS,
  type BackdropId,
  type BackdropShader,
} from './backdropShaders';
import { createShaderRenderer, type ShaderPointer, type ShaderRenderer } from './shaderRenderer';

/** About 30 frames a second is plenty for motion this slow. */
const FRAME_INTERVAL_MS = 32;

/** How far the eased pointer closes on the real one each frame. */
const POINTER_EASE = 0.18;
const PRESENCE_EASE = 0.07;

interface ShaderBackdropProps {
  /** One of the takeover's backdrops by name, or another shader. */
  backdrop: BackdropId | BackdropShader;
  /** `panel` fills the left of the desktop takeover; `band` is a wide strip: above the form on small screens, or the homepage's end. */
  layout: 'panel' | 'band';
  /** Passes a mouse over the backdrop to the shader, eased, as `uPointer`. */
  interactive?: boolean;
  className?: string;
}

function resolve(backdrop: BackdropId | BackdropShader): BackdropShader {
  if (typeof backdrop !== 'string') return backdrop;
  return {
    id: backdrop,
    source: BACKDROP_SHADERS[backdrop],
    maxPixelRatio: BACKDROP_MAX_PIXEL_RATIO[backdrop],
  };
}

/**
 * An animated backdrop, drawn live with WebGL2. Without WebGL2 the dark ground
 * shows instead; with reduced motion the first frame holds still. It draws
 * only while on screen, so one far down a page costs nothing until it shows.
 */
export function ShaderBackdrop({
  backdrop,
  layout,
  interactive = false,
  className,
}: ShaderBackdropProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const { id, source, maxPixelRatio } = resolve(backdrop);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    // A fresh canvas per run, since disposing loses the WebGL context for good.
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
    host.appendChild(canvas);

    let renderer: ShaderRenderer | null = null;
    try {
      renderer = createShaderRenderer(canvas, source, {
        layout: layout === 'band' ? 1 : 0,
        maxPixelRatio,
      });
    } catch (error) {
      console.error('Shader backdrop failed to start:', error);
    }
    if (!renderer) {
      canvas.remove();
      return;
    }

    const active = renderer;
    active.render(0);

    // The mouse in viewport coordinates, or null once it leaves the window.
    let mouse: { x: number; y: number } | null = null;
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') mouse = { x: event.clientX, y: event.clientY };
    };
    const onOut = (event: PointerEvent) => {
      if (!event.relatedTarget) mouse = null;
    };
    const pointer: ShaderPointer = { x: 0, y: 0, strength: 0 };
    const followPointer = () => {
      const rect = host.getBoundingClientRect();
      const inside =
        mouse != null &&
        mouse.x >= rect.left &&
        mouse.x <= rect.right &&
        mouse.y >= rect.top &&
        mouse.y <= rect.bottom;
      if (inside && mouse) {
        const x = mouse.x - rect.left;
        const y = mouse.y - rect.top;
        // Jump to where it came in rather than sliding there from far away.
        const ease = pointer.strength < 0.02 ? 1 : POINTER_EASE;
        pointer.x += (x - pointer.x) * ease;
        pointer.y += (y - pointer.y) * ease;
      }
      pointer.strength += ((inside ? 1 : 0) - pointer.strength) * PRESENCE_EASE;
      return pointer;
    };

    let frame = 0;
    let resizeObserver: ResizeObserver | null = null;
    let visibility: IntersectionObserver | null = null;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      resizeObserver = new ResizeObserver(() => active.render(0));
      resizeObserver.observe(canvas);
    } else {
      const start = performance.now();
      let drawnAt = start;
      const tick = (now: number) => {
        frame = requestAnimationFrame(tick);
        if (now - drawnAt < FRAME_INTERVAL_MS) return;
        drawnAt = now;
        active.render((now - start) / 1000, interactive ? followPointer() : undefined);
      };
      visibility = new IntersectionObserver(([entry]) => {
        cancelAnimationFrame(frame);
        if (entry.isIntersecting) frame = requestAnimationFrame(tick);
      });
      visibility.observe(host);
      if (interactive) {
        window.addEventListener('pointermove', onMove, { passive: true });
        document.addEventListener('pointerout', onOut);
      }
    }

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver?.disconnect();
      visibility?.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerout', onOut);
      active.dispose();
      canvas.remove();
    };
  }, [source, maxPixelRatio, layout, interactive]);

  return (
    <div
      ref={hostRef}
      className={cn('overflow-hidden bg-[#02040c]', className)}
      data-backdrop={id}
      aria-hidden="true"
    />
  );
}
