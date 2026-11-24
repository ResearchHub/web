import { createTransformer } from './transformer';
import { ID } from './root';

/**
 * Where a donor's donor-advised fund is held. `ENDAOMENT` is the existing
 * connect-and-pay flow; the others give a grant to Endaoment by hand.
 */
export type DafProvider = 'FIDELITY' | 'SCHWAB' | 'VANGUARD' | 'NPT' | 'OTHER';

export type DafProviderChoice = DafProvider | 'ENDAOMENT';

/**
 * STARTED: reference code issued. PENDING: the donor says they recommended the
 * grant. RECEIVED: staff matched it and it counts. CANCELLED: withdrawn.
 */
export type DafPledgeStatus = 'STARTED' | 'PENDING' | 'RECEIVED' | 'CANCELLED';

/** A grant a donor recommends from their DAF, visible only to them until it arrives. */
export interface DafPledge {
  id: ID;
  fundraiseId: ID;
  provider: DafProvider;
  providerLabel: string;
  amountCents: number;
  feeCents: number;
  /** What the donor recommends from their DAF: amount plus fee. */
  grantAmountCents: number;
  referenceCode: string;
  status: DafPledgeStatus;
  grantPurpose: string;
  recipientName: string;
  recipientEin: string;
  fundName: string;
  createdDate: string;
  confirmedDate: string | null;
  receivedDate: string | null;
  cancelledDate: string | null;
}

export const transformDafPledge = createTransformer<any, DafPledge>((raw) => ({
  id: raw.id,
  fundraiseId: raw.fundraise,
  provider: raw.provider,
  providerLabel: raw.provider_label,
  amountCents: raw.amount_cents,
  feeCents: raw.fee_cents,
  grantAmountCents: raw.grant_amount_cents,
  referenceCode: raw.reference_code,
  status: raw.status,
  grantPurpose: raw.grant_purpose,
  recipientName: raw.recipient_name,
  recipientEin: raw.recipient_ein,
  fundName: raw.fund_name,
  createdDate: raw.created_date,
  confirmedDate: raw.confirmed_date ?? null,
  receivedDate: raw.received_date ?? null,
  cancelledDate: raw.cancelled_date ?? null,
}));
