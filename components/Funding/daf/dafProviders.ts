import type { DafProviderChoice } from '@/types/dafPledge';

export interface DafProviderInfo {
  id: DafProviderChoice;
  name: string;
  /** Name in running text ("Recommend it at Fidelity Charitable"). */
  shortName: string;
  /** Shortest name, for the panel title ("Give $5,000 from Fidelity"). */
  titleName: string;
  /** Monogram on the tile. */
  mono: string;
  /** Tile background, from the provider's own brand colour. */
  color: string;
  /** Second line on the tile. */
  note: string;
  /** Where the donor recommends the grant; none for "Another provider". */
  url?: string;
  /** Grants under this many dollars aren't accepted by the provider. */
  minimumGrantUsd?: number;
}

/** The DAF providers a donor can pick from, in the order shown. */
export const DAF_PROVIDERS: DafProviderInfo[] = [
  {
    id: 'FIDELITY',
    name: 'Fidelity Charitable',
    shortName: 'Fidelity Charitable',
    titleName: 'Fidelity',
    mono: 'FC',
    color: '#0f6e3f',
    note: 'Paste 3 fields',
    url: 'https://www.fidelitycharitable.org/',
    minimumGrantUsd: 50,
  },
  {
    id: 'SCHWAB',
    name: 'Schwab DAFgiving360',
    shortName: 'DAFgiving360',
    titleName: 'Schwab',
    mono: 'S',
    color: '#1b6fb5',
    note: 'Paste 3 fields',
    url: 'https://www.dafgiving360.org/',
    minimumGrantUsd: 50,
  },
  {
    id: 'VANGUARD',
    name: 'Vanguard Charitable',
    shortName: 'Vanguard Charitable',
    titleName: 'Vanguard',
    mono: 'V',
    color: '#8a1c1c',
    note: '$500 minimum',
    url: 'https://www.vanguardcharitable.org/',
    minimumGrantUsd: 500,
  },
  {
    id: 'NPT',
    name: 'National Philanthropic Trust',
    shortName: 'National Philanthropic Trust',
    titleName: 'NPT',
    mono: 'NPT',
    color: '#4b3f8f',
    note: 'Paste 3 fields',
    url: 'https://www.nptrust.org/',
  },
  {
    id: 'ENDAOMENT',
    name: 'Endaoment',
    shortName: 'Endaoment',
    titleName: 'Endaoment',
    mono: 'E',
    color: '#0b1530',
    note: 'Connect · instant',
  },
  {
    id: 'OTHER',
    name: 'Another provider',
    shortName: 'your provider',
    titleName: 'your DAF',
    mono: '…',
    color: '#6b7280',
    note: 'Community foundation, bank…',
  },
];

export function getDafProvider(id: DafProviderChoice): DafProviderInfo {
  return DAF_PROVIDERS.find((provider) => provider.id === id) ?? DAF_PROVIDERS[0];
}
