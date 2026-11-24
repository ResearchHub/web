/** A donor-advised fund a funder can give from, by its logo, hotlinked from the provider's site. */
interface DafLogo {
  readonly name: string;
  readonly src: string;
  /** Pixels tall, so wordmarks and stacked marks read at one size. */
  readonly height: number;
}

/** In the order the DAF picker in PR #4545 lists them. */
const DAF_LOGOS: readonly DafLogo[] = [
  {
    name: 'Fidelity Charitable',
    src: 'https://www.fidelitycharitable.org/content/dam/fc-public/site-design-assets/fc-logos/fc-logo-horizontal-white.svg',
    height: 13,
  },
  {
    name: 'Schwab DAFgiving360',
    src: 'https://www.dafgiving360.org/themes/custom/sch_beacon_charitable/imgs/DAFgiving360-Reverse.png',
    height: 34,
  },
  {
    name: 'Vanguard Charitable',
    src: 'https://www.vanguardcharitable.org/sites/default/files/VC_Logo_2025_Color_143x60.svg',
    height: 28,
  },
  {
    name: 'National Philanthropic Trust',
    src: 'https://www.nptrust.org/wp-content/themes/push10-npt/assets/imgs/NPTLogo.svg',
    height: 28,
  },
  { name: 'Endaoment', src: '/logos/endaoment-wordmark-color.png', height: 17 },
];

/** The donor-advised funds a funder can give from, under the prompt. */
export function DafLogoRow({ className }: { readonly className?: string }) {
  return (
    <div className={className}>
      <p className="text-xs text-gray-500">Give from your donor-advised fund</p>
      <ul className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-2.5">
        {DAF_LOGOS.map((logo) => (
          <li key={logo.name}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logo.src}
              alt={logo.name}
              title={logo.name}
              style={{ height: logo.height }}
              loading="lazy"
              referrerPolicy="no-referrer"
              // One ink for every logo: two providers publish theirs only in white.
              className="w-auto opacity-50 brightness-0"
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
