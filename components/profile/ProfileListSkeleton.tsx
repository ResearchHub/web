/** Rows of a profile list while it loads: a thumbnail and two lines each. */
export function ProfileListSkeleton({ rows = 4 }: { readonly rows?: number }) {
  return (
    <ul className="animate-pulse" aria-hidden="true">
      {Array.from({ length: rows }, (_, index) => (
        <li key={index} className="flex items-center gap-3 border-b border-gray-100 py-3">
          <span className="h-12 w-12 shrink-0 rounded-[10px] bg-gray-100" />
          <span className="flex min-w-0 flex-1 flex-col gap-2">
            <span className="h-2.5 w-16 rounded bg-gray-100" />
            <span className="h-3.5 w-4/5 rounded bg-gray-100" />
          </span>
          <span className="h-4 w-14 rounded bg-gray-100" />
        </li>
      ))}
    </ul>
  );
}
