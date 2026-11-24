import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-hot-toast';

/** Copies text to the clipboard; `copied` stays true for two seconds after. */
export function useCopy() {
  const [copied, setCopied] = useState(false);
  const resetTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(resetTimeout.current), []);

  const copy = (value: string) => {
    navigator.clipboard
      .writeText(value)
      .then(() => {
        setCopied(true);
        toast.success('Copied to clipboard');
        clearTimeout(resetTimeout.current);
        resetTimeout.current = setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => toast.error('Failed to copy'));
  };

  return { copied, copy };
}
