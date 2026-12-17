// services/next-auth.d.ts
import 'next-auth';

declare module 'next-auth' {
  interface Session {
    userId: string;
    authToken?: string;
    isLoggedIn?: boolean;
    error?: string;
  }

  interface JWT {
    authToken?: string;
    isLoggedIn?: boolean;
    error?: string;
    userId: string;
  }
}
