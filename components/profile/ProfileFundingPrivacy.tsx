'use client';

import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

/**
 * The author's own switch, under their numbers, for whether visitors see what
 * they gave: the "Funded research" number and the list of works behind it.
 */
export function ProfileFundingPrivacy({
  isPublic,
  onChange,
}: {
  readonly isPublic: boolean;
  readonly onChange: (isPublic: boolean) => Promise<void>;
}) {
  const [isSaving, setIsSaving] = useState(false);
  const Icon = isPublic ? Eye : EyeOff;

  const toggle = async () => {
    setIsSaving(true);
    try {
      await onChange(!isPublic);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <p className="mt-2.5 flex items-center gap-1.5 text-xs text-gray-500">
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>
        {isPublic ? 'Everyone can see what you gave.' : 'Only you can see what you gave.'}
      </span>
      <button
        type="button"
        onClick={toggle}
        disabled={isSaving}
        className="font-semibold text-primary-600 hover:underline disabled:opacity-50"
      >
        {isPublic ? 'Hide' : 'Show'}
      </button>
    </p>
  );
}

/** Above the author's own list of what they gave, while only they can see it. */
export function OnlyYouCanSeeThis() {
  return (
    <p className="mb-1 flex items-center gap-1.5 text-xs text-gray-500">
      <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      Only you can see this.
    </p>
  );
}
