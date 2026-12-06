import { cn } from '@/utils/styles';

/** The radio dot of a row in the fund panel's payment list. */
export function MethodRadio({
  checked,
  size = 'md',
}: Readonly<{ checked: boolean; size?: 'sm' | 'md' }>) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full border-2 transition-colors',
        size === 'sm' ? 'h-4 w-4' : 'h-5 w-5',
        checked ? 'border-primary-600' : 'border-gray-300'
      )}
    >
      {checked && (
        <span
          className={cn('rounded-full bg-primary-600', size === 'sm' ? 'h-2 w-2' : 'h-2.5 w-2.5')}
        />
      )}
    </span>
  );
}
