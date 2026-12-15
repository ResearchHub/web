/** Numbered links to the source list at the foot of the page. */
export function Refs({ ids }: { ids: number[] }) {
  if (ids.length === 0) return null;
  return (
    <span className="ml-1 whitespace-nowrap text-[0.8em] text-[var(--o-mute)]">
      {ids.map((id, i) => (
        <a
          key={id}
          href={`#source-${id}`}
          className="hover:text-[var(--o-text)]"
          aria-label={`Source ${id}`}
        >
          {i === 0 ? '[' : ''}
          {id}
          {i === ids.length - 1 ? ']' : ','}
        </a>
      ))}
    </span>
  );
}
