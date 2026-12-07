import { NextResponse, type NextFetchEvent, type NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { withAuth, type NextRequestWithAuth } from 'next-auth/middleware';

import { SHARE_TOKEN_HEADER, SHARE_TOKEN_PARAM } from '@/lib/shareToken/constants';

// Gate protected routes on a valid session token.
// This is only an optimistic redirect — real authorization is enforced server-side
// (see services/client.ts).
const requireAuth = withAuth({
  callbacks: {
    authorized: ({ token }) => !!token,
  },
});

// Copies `?st=` onto a request header because layouts are never given
// `searchParams` — only pages are. The proposal layout is what fetches the work
// and calls `notFound()`, so it has to read the token from somewhere other than
// the query string. Cleared when absent so the URL stays the only source of
// truth and the header cannot be spoofed.
function forwardShareToken(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  const shareToken = request.nextUrl.searchParams.get(SHARE_TOKEN_PARAM);

  if (shareToken) {
    requestHeaders.set(SHARE_TOKEN_HEADER, shareToken);
  } else {
    requestHeaders.delete(SHARE_TOKEN_HEADER);
  }

  return NextResponse.next({ request: { headers: requestHeaders } });
}

const isProposalRoute = (pathname: string) =>
  pathname === '/proposal' || pathname.startsWith('/proposal/');

// The workspace's start screen is public: a signed-out visitor can see it and
// type, and signs in when they send. A document open in it is someone's own,
// so that stays gated.
const isWorkspaceStart = (request: NextRequest) =>
  request.nextUrl.pathname === '/workspace' && !request.nextUrl.searchParams.has('note');

// Signed-out visitors get the landing page at `/`; signed-in members get
// their homepage (app/page.tsx), and the feed is at `/activity`. The landing
// page is only ever served under `/`, so its own path goes back there.
const LANDING_PAGE = '/landing';

// In development `/?member` shows the members' homepage signed out, so it can
// be checked against an API that can't sign anyone in.
const previewsMemberHome = (request: NextRequest) =>
  process.env.NODE_ENV === 'development' && request.nextUrl.searchParams.has('member');

async function routeHome(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname === LANDING_PAGE) return NextResponse.redirect(new URL(`/${search}`, request.url));
  if (previewsMemberHome(request) || (await getToken({ req: request }))) {
    return NextResponse.next();
  }
  return NextResponse.rewrite(new URL(`${LANDING_PAGE}${search}`, request.url));
}

export function proxy(request: NextRequest, event: NextFetchEvent) {
  const { pathname } = request.nextUrl;
  if (pathname === '/' || pathname === LANDING_PAGE) return routeHome(request);
  // Proposal pages are public and matched only to forward the share token. Every
  // other route in the matcher is auth-gated, so a new public route needs a
  // branch here too.
  if (isProposalRoute(request.nextUrl.pathname)) {
    return forwardShareToken(request);
  }
  if (isWorkspaceStart(request)) return NextResponse.next();

  return requireAuth(request as NextRequestWithAuth, event);
}

export const config = {
  matcher: [
    '/',
    '/landing',
    '/workspace',
    '/recruiting/start',
    '/recruiting/search/:path*',
    '/referral',
    '/lists',
    '/list/:path*',
    '/proposal/:path*',
    '/oauth/authorize',
  ],
};
