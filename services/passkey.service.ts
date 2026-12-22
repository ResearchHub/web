import { ApiClient } from './client';
import {
  transformPasskey,
  type Passkey,
  type PasskeyApiResponse,
  type PasskeyLoginOptionsApiResponse,
} from '@/types/passkey';

export class PasskeyService {
  private static readonly BASE_PATH = '/api/auth/passkeys';

  static async list(): Promise<Passkey[]> {
    const response = await ApiClient.get<{ results: PasskeyApiResponse[] }>(`${this.BASE_PATH}/`);
    return response.results.map(transformPasskey);
  }

  static async getRegistrationOptions(): Promise<PublicKeyCredentialCreationOptionsJSON> {
    return ApiClient.post<PublicKeyCredentialCreationOptionsJSON>(
      `${this.BASE_PATH}/register/begin/`
    );
  }

  /** If `name` is empty, the backend names the passkey "Passkey". */
  static async completeRegistration(
    credential: RegistrationResponseJSON,
    name: string
  ): Promise<Passkey> {
    const response = await ApiClient.post<PasskeyApiResponse>(
      `${this.BASE_PATH}/register/complete/`,
      { credential, name }
    );
    return transformPasskey(response);
  }

  static async getLoginOptions(): Promise<PasskeyLoginOptionsApiResponse> {
    return ApiClient.post<PasskeyLoginOptionsApiResponse>(`${this.BASE_PATH}/login/begin/`);
  }

  /** Returns the auth token for the user who owns the passkey. */
  static async completeLogin(
    sessionId: string,
    credential: AuthenticationResponseJSON
  ): Promise<string> {
    const response = await ApiClient.post<{ key: string }>(`${this.BASE_PATH}/login/complete/`, {
      credential,
      session_id: sessionId,
    });
    return response.key;
  }

  static async rename(id: number, name: string): Promise<void> {
    await ApiClient.patch(`${this.BASE_PATH}/${id}/`, { name });
  }

  static async remove(id: number): Promise<void> {
    await ApiClient.deleteNoContent(`${this.BASE_PATH}/${id}/`);
  }
}
