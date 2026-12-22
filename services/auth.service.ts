import { ApiClient } from './client';
import {
  type LoginApiRequest,
  type LoginApiResponse,
  type RegisterApiRequest,
  type CheckAccountApiResponse,
  type PasswordResetConfirmRequest,
  type VerifyMfaApiRequest,
  type VerifyMfaApiResponse,
  type MfaStatusApiResponse,
  type MfaTotpActivateInitApiResponse,
  type MfaTotpActivateConfirmApiRequest,
  type MfaTotpActivateConfirmApiResponse,
  type MfaTotpDeactivateApiRequest,
  ApiError,
} from './types';
import type { User } from '@/types/user';
import { transformUser } from '@/types/user';

// Debug flag - set to true to enable detailed authentication logging
const DEBUG_AUTH = true;

export class AuthError extends Error {
  constructor(
    message: string,
    public readonly code?: number
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

export class AuthService {
  private static readonly BASE_PATH = '/api';

  static async checkAccount(email: string) {
    return ApiClient.post<CheckAccountApiResponse>(`${this.BASE_PATH}/user/check_account/`, {
      email,
    });
  }

  static async login(credentials: LoginApiRequest) {
    return ApiClient.post<LoginApiResponse>(`${this.BASE_PATH}/auth/login/`, credentials);
  }

  static async register(credentials: RegisterApiRequest) {
    try {
      return await ApiClient.post<User>(`${this.BASE_PATH}/auth/register/`, credentials);
    } catch (error: any) {
      const { status } = error.message;
      const data = error instanceof ApiError ? error.errors : {};
      const errorMsg = Object.values(data as Record<string, string[]>)?.[0]?.[0];
      throw new AuthError(errorMsg || 'Registration failed', status);
    }
  }

  static async verifyEmail(key: string) {
    try {
      return await ApiClient.post<{ key: string }>(
        `${this.BASE_PATH}/auth/register/verify-email/`,
        { key }
      );
    } catch (error: any) {
      if (error instanceof ApiError) {
        const errorValues = Object.values(error.errors as Record<string, string[]>)?.[0];
        const errorMessage = Array.isArray(errorValues)
          ? errorValues[0]
          : typeof errorValues === 'string'
            ? errorValues
            : 'Email verification failed';
        throw new ApiError(errorMessage, error.status, error.errors);
      }

      throw new ApiError('Email verification failed', 500);
    }
  }

  /**
   * Sends another verification link, to an account whose email was never verified; any other
   * address gets nothing. The API answers the same either way.
   */
  static async resendVerificationEmail(email: string) {
    // Accounts are kept in lower case, and this lookup is exact.
    return ApiClient.post<{ detail: string }>(`${this.BASE_PATH}/auth/register/resend-email/`, {
      email: email.trim().toLowerCase(),
    });
  }

  static async resetPassword(email: string) {
    return ApiClient.post(`${this.BASE_PATH}/auth/password-reset/`, { email });
  }

  static async confirmPasswordReset(data: PasswordResetConfirmRequest) {
    try {
      return await ApiClient.post<{ key: string }>(`${this.BASE_PATH}/auth/confirm/`, data);
    } catch (error: any) {
      if (error instanceof ApiError) {
        const errorValues = Object.values(error.errors as Record<string, string[]>)?.[0];
        const errorMessage = Array.isArray(errorValues)
          ? errorValues[0]
          : typeof errorValues === 'string'
            ? errorValues
            : 'Password reset confirmation failed';
        throw new ApiError(errorMessage, error.status, error.errors);
      }

      throw new ApiError('Password reset confirmation failed', 500);
    }
  }

  static async verifyMfa(data: VerifyMfaApiRequest) {
    try {
      return await ApiClient.post<VerifyMfaApiResponse>(`${this.BASE_PATH}/auth/mfa/verify/`, data);
    } catch (error) {
      if (error instanceof ApiError) {
        const errorValues = Object.values(error.errors as Record<string, string[]>)?.[0];
        const errorMessage = Array.isArray(errorValues)
          ? errorValues[0]
          : typeof errorValues === 'string'
            ? errorValues
            : 'MFA verification failed';
        throw new ApiError(errorMessage, error.status, error.errors);
      }

      throw new ApiError('MFA verification failed', 500);
    }
  }

  static async getMfaStatus() {
    return ApiClient.get<MfaStatusApiResponse>(`${this.BASE_PATH}/auth/mfa/status/`);
  }

  static async initMfaSetup() {
    return ApiClient.get<MfaTotpActivateInitApiResponse>(
      `${this.BASE_PATH}/auth/mfa/totp/activate/`
    );
  }

  static async activateMfa(data: MfaTotpActivateConfirmApiRequest) {
    return ApiClient.post<MfaTotpActivateConfirmApiResponse>(
      `${this.BASE_PATH}/auth/mfa/totp/activate/`,
      data
    );
  }

  static async deactivateMfa(data: MfaTotpDeactivateApiRequest) {
    return ApiClient.post<{ detail: string }>(`${this.BASE_PATH}/auth/mfa/totp/deactivate/`, data);
  }

  static async fetchUserData(authToken: string): Promise<{ results: User[] }> {
    const url = `${process.env.NEXT_PUBLIC_API_URL}/api/user/`;

    if (DEBUG_AUTH) {
      console.log('[AuthService] Fetching user data', {
        url,
        hasAuthToken: !!authToken,
        tokenLength: authToken?.length,
        timestamp: new Date().toISOString(),
      });
    }

    const response = await fetch(url, {
      headers: {
        Authorization: `Token ${authToken}`,
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      console.error('[AuthService] Failed to fetch user data', {
        status: response.status,
        statusText: response.statusText,
        url,
        timestamp: new Date().toISOString(),
      });
      throw new AuthError('Failed to fetch user data', response.status);
    }

    const data = await response.json();

    if (DEBUG_AUTH) {
      console.log('[AuthService] User data fetched successfully', {
        resultsCount: data.results?.length || 0,
        hasResults: !!data.results,
        timestamp: new Date().toISOString(),
      });
    }

    return {
      results: data.results.map(transformUser),
    };
  }

  static async authenticateWithX(
    credentials: {
      code: string;
      code_verifier: string;
      redirect_uri: string;
    },
    authToken?: string
  ): Promise<{ key: string; access_token: string }> {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}${this.BASE_PATH}/auth/x/login/`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...(authToken && { Authorization: `Token ${authToken}` }),
        },
        body: JSON.stringify(credentials),
      }
    );

    if (!response.ok) {
      throw new AuthError('X authentication failed', response.status);
    }

    return response.json();
  }

  static async googleLogin(tokens: { access_token?: string; id_token?: string }) {
    const url = `${process.env.NEXT_PUBLIC_API_URL}${this.BASE_PATH}/auth/google/login/`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          access_token: tokens.access_token,
          id_token: tokens.id_token,
        }),
      });

      if (!response.ok) {
        // Log error details for debugging
        const errorBody = await response.text().catch(() => 'Unable to read response body');
        console.error('[AuthService] Google login failed', {
          status: response.status,
          statusText: response.statusText,
          errorBody: errorBody,
          hasAccessToken: !!tokens.access_token,
          hasIdToken: !!tokens.id_token,
          url: url,
          timestamp: new Date().toISOString(),
        });

        switch (response.status) {
          case 401:
            throw new Error('AuthenticationFailed');
          case 403:
            throw new Error('AccessDenied');
          case 409:
            throw new Error('Verification');
          default:
            throw new Error('AuthenticationFailed');
        }
      }

      const data = await response.json();

      // Validate response data
      if (!data || !data.key) {
        console.error('[AuthService] Google login response missing key', {
          hasData: !!data,
          hasKey: !!data?.key,
          responseKeys: data ? Object.keys(data) : [],
        });
      }

      return data;
    } catch (error) {
      // Log network or parsing errors
      console.error('[AuthService] Google login exception', {
        error: error instanceof Error ? error.message : 'Unknown error',
        errorType: error instanceof Error ? error.constructor.name : typeof error,
        url: url,
        hasAccessToken: !!tokens.access_token,
        hasIdToken: !!tokens.id_token,
        timestamp: new Date().toISOString(),
      });
      throw error;
    }
  }
}
