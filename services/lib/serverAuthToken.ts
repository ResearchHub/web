/**
 * The signed-in person's API token while a page renders on the server, and null
 * in the browser. The sign-in code is imported here rather than at the top of
 * the services that need it: those are in every page, and it would send the
 * browser 330 KB of code only the server runs.
 */
export async function getServerAuthToken(): Promise<string | null> {
  if (typeof window === 'undefined') {
    const [{ getServerSession }, { authOptions }] = await Promise.all([
      import('next-auth/next'),
      import('@/app/api/auth/[...nextauth]/auth.config'),
    ]);
    const session = await getServerSession(authOptions);
    return session?.authToken ?? null;
  }
  return null;
}
