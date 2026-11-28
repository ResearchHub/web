/**
 * The countries the location filter offers, and the region shortcuts that
 * fill in a list of them. The server stores only country codes: a region is
 * expanded here, and the recruiter can then edit the countries it added.
 */

import { countryName } from '../personFormat';

/** ISO 3166-1 alpha-2, every officially assigned code. */
const ISO_CODES =
  'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ ' +
  'CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR ' +
  'GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP ' +
  'KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT ' +
  'MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW ' +
  'SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG ' +
  'UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW';

export interface CountryOption {
  readonly code: string;
  readonly name: string;
}

let allCountries: CountryOption[] | null = null;

/** Every country, by English name. */
export function countryOptions(): CountryOption[] {
  if (allCountries == null) {
    allCountries = ISO_CODES.split(' ')
      .map((code) => ({ code, name: countryName(code) }))
      .sort((a, b) => a.name.localeCompare(b.name, 'en'));
  }
  return allCountries;
}

const EU = [
  'AT',
  'BE',
  'BG',
  'HR',
  'CY',
  'CZ',
  'DK',
  'EE',
  'FI',
  'FR',
  'DE',
  'GR',
  'HU',
  'IE',
  'IT',
  'LV',
  'LT',
  'LU',
  'MT',
  'NL',
  'PL',
  'PT',
  'RO',
  'SK',
  'SI',
  'ES',
  'SE',
];

export interface RegionShortcut {
  readonly id: string;
  readonly label: string;
  readonly countries: readonly string[];
}

/** Shortcuts that add a region's countries to the list. */
export const REGION_SHORTCUTS: readonly RegionShortcut[] = [
  { id: 'eu', label: 'EU', countries: EU },
  {
    id: 'europe',
    label: 'Europe',
    // The EU, the rest of the EEA, the UK and Switzerland, the microstates,
    // the Western Balkans and the EU's eastern neighbours.
    countries: [
      ...EU,
      'GB',
      'NO',
      'CH',
      'IS',
      'LI',
      'AD',
      'MC',
      'SM',
      'VA',
      'AL',
      'BA',
      'ME',
      'MK',
      'RS',
      'UA',
      'MD',
    ],
  },
  { id: 'north-america', label: 'North America', countries: ['US', 'CA', 'MX'] },
  {
    id: 'asia-pacific',
    label: 'Asia-Pacific',
    countries: [
      'AU',
      'NZ',
      'JP',
      'KR',
      'CN',
      'HK',
      'MO',
      'TW',
      'SG',
      'MY',
      'TH',
      'VN',
      'PH',
      'ID',
      'IN',
      'PK',
      'BD',
      'LK',
      'NP',
      'KH',
      'MN',
    ],
  },
];

/** The region whose countries are exactly `codes`, if any. */
export function regionMatching(codes: readonly string[]): RegionShortcut | null {
  const chosen = new Set(codes);
  return (
    REGION_SHORTCUTS.find(
      (region) =>
        region.countries.length === chosen.size &&
        region.countries.every((code) => chosen.has(code))
    ) ?? null
  );
}

/** Whether every country of `region` is in `codes`. */
export const regionIncluded = (region: RegionShortcut, codes: readonly string[]): boolean =>
  region.countries.every((code) => codes.includes(code));
