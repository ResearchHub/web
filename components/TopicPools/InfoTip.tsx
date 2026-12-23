import type { CSSProperties, ReactNode } from 'react';
import { Tooltip } from '@/components/ui/Tooltip';
import { cn } from '@/utils/styles';

/** The pool pages' tooltip: opens on hover, focus or tap. `className` and `style` size the trigger. */
export function InfoTip({
  content,
  className,
  style,
  children,
}: {
  readonly content: ReactNode;
  readonly className?: string;
  readonly style?: CSSProperties;
  readonly children: ReactNode;
}) {
  return (
    <div className={cn('flex', className)} style={style}>
      <Tooltip
        content={content}
        position="top"
        width="w-[290px]"
        className="rounded-2xl p-4 text-left text-[15px] leading-[21px] text-gray-700 shadow-xl"
        wrapperClassName="h-auto w-full"
      >
        {children}
      </Tooltip>
    </div>
  );
}

/** A tooltip's first line, with an optional figure on the right. */
export function TipTitle({
  children,
  figure,
}: {
  readonly children: ReactNode;
  readonly figure?: string;
}) {
  return (
    <p className="flex justify-between gap-4 text-[16px] font-semibold leading-[21px] text-navy">
      <span className="text-balance">{children}</span>
      {figure && <span className="tabular-nums">{figure}</span>}
    </p>
  );
}

/** One person or source in a tooltip: its face, its name and its amount. */
export function TipRow({
  face,
  name,
  figure,
}: {
  readonly face: ReactNode;
  readonly name: string;
  readonly figure?: string;
}) {
  return (
    <li className="flex items-center gap-2.5">
      {face}
      <span className="min-w-0 flex-1 truncate text-navy">{name}</span>
      {figure && <span className="font-medium tabular-nums text-navy">{figure}</span>}
    </li>
  );
}
