import { SHARE_TOKEN_PARAM } from './constants';

export function withShareToken(url: string, shareToken?: string | null): string {
  if (!shareToken) {
    return url;
  }
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}${SHARE_TOKEN_PARAM}=${encodeURIComponent(shareToken)}`;
}
