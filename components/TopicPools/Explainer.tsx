'use client';

import { useState, type ReactNode } from 'react';
import { BaseModal } from '@/components/ui/BaseModal';

/** A button that opens an explanation too long for the page itself. */
export function Explainer({
  label,
  title,
  className,
  maxWidth = 'max-w-[560px]',
  children,
}: {
  readonly label: ReactNode;
  readonly title: string;
  readonly className?: string;
  readonly maxWidth?: string;
  readonly children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        {label}
      </button>
      <BaseModal
        isOpen={open}
        onClose={() => setOpen(false)}
        maxWidth={maxWidth}
        padding="p-5 tablet:!p-8"
        title={<span className="text-[20px] font-semibold leading-7 text-navy">{title}</span>}
      >
        {children}
      </BaseModal>
    </>
  );
}
