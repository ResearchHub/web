import { createTransformer } from './transformer';
import { ID } from './root';

export type DafSponsor =
  | 'FIDELITY_CHARITABLE'
  | 'SCHWAB_DAFGIVING360'
  | 'VANGUARD_CHARITABLE'
  | 'NATIONAL_PHILANTHROPIC_TRUST'
  | 'GOLDMAN_SACHS'
  | 'SILICON_VALLEY_CF'
  | 'MORGAN_STANLEY_GIFT'
  | 'AMERICAN_ENDOWMENT_FOUNDATION'
  | 'REN'
  | 'NATIONAL_CHRISTIAN_FOUNDATION'
  | 'BANK_OF_AMERICA'
  | 'JEWISH_COMMUNAL_FUND'
  | 'RAYMOND_JAMES_CHARITABLE'
  | 'US_CHARITABLE_GIFT_TRUST'
  | 'DAFFY'
  | 'OTHER';

export type DafGrantStatus = 'STARTED' | 'RECOMMENDED' | 'RECEIVED' | 'CANCELLED';

/** A grant a donor recommends from a DAF held outside Endaoment (`/api/daf_grant/`). */
export interface DafGrant {
  id: number;
  /** Set for a grant to a proposal; null for one to an RFP's funding pool. */
  fundraiseId: ID | null;
  amountCents: number;
  feeCents: number;
  sponsor: DafSponsor;
  /** Goes in the grant purpose so staff can match the money to this gift. */
  referenceCode: string;
  /** The purpose line, naming our fund, that Endaoment needs to route the grant. */
  grantPurpose: string;
  status: DafGrantStatus;
  createdDate: string;
  /** Who sent the grant and the proposal or RFP it funds, served to moderators only. */
  /** The name on the donor's DAF account when given, otherwise their account name. */
  donorName?: string;
  donorEmail?: string;
  title?: string;
  postId: ID;
}

export const transformDafGrant = createTransformer<any, DafGrant>((raw) => ({
  id: raw.id,
  fundraiseId: raw.fundraise,
  amountCents: raw.amount_cents,
  feeCents: raw.fee_cents,
  sponsor: raw.sponsor,
  referenceCode: raw.reference_code,
  grantPurpose: raw.grant_purpose,
  status: raw.status,
  createdDate: raw.created_date,
  donorName: raw.first_name ? `${raw.first_name} ${raw.last_name}` : raw.account_name,
  donorEmail: raw.donor_email,
  title: raw.title,
  postId: raw.post_id,
}));
