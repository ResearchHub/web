import type { ReactNode } from 'react';

interface PageMessageProps {
  readonly title: string;
  readonly text: string;
  /** Buttons for where to go from here. */
  readonly children: ReactNode;
}

/** A page with nothing else to show: what happened, and where to go from here. */
export function PageMessage({ title, text, children }: PageMessageProps) {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-[480px] flex-col items-center justify-center text-center">
      <h1 className="text-[32px] font-semibold leading-tight tracking-[-0.04em] text-navy">
        {title}
      </h1>
      <p className="mt-3 text-balance text-[17px] leading-relaxed text-navy/70">{text}</p>
      <div className="mt-7 flex flex-wrap justify-center gap-2.5">{children}</div>
    </div>
  );
}
