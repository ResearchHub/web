import { createTransformer } from './transformer';

/** The backend's limit for a passkey name. */
export const MAX_PASSKEY_NAME_LENGTH = 255;

export interface PasskeyApiResponse {
  id: number;
  name: string;
  credential_id: string;
  created_at: string;
  last_used_at: string | null;
  transports: string[];
  discoverable: boolean;
}

export interface Passkey {
  id: number;
  name: string;
  createdAt: string;
  lastUsedAt: string | null;
}

export const transformPasskey = createTransformer<PasskeyApiResponse, Passkey>((raw) => ({
  id: raw.id,
  name: raw.name,
  createdAt: raw.created_at,
  lastUsedAt: raw.last_used_at,
}));

/** Options for `navigator.credentials.get()`, plus the server's ID for this login attempt. */
export type PasskeyLoginOptionsApiResponse = PublicKeyCredentialRequestOptionsJSON & {
  session_id: string;
};
