/** In the order the DAF picker in PR #4545 lists them. */
const DAF_PROVIDER_NAMES: readonly string[] = [
  'Fidelity Charitable',
  'Schwab DAFgiving360',
  'Vanguard Charitable',
  'National Philanthropic Trust',
  'Endaoment',
];

/** The donor-advised funds a funder can give from, under the prompt. */
export function DafProviderLine({ className }: { readonly className?: string }) {
  return (
    <p className={className}>
      <span className="text-gray-500">Give from your donor-advised fund: </span>
      {DAF_PROVIDER_NAMES.map((name, index) => (
        <span key={name} className="text-gray-700">
          {index > 0 && ' · '}
          <span className="whitespace-nowrap">{name}</span>
        </span>
      ))}
    </p>
  );
}
