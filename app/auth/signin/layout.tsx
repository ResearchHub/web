import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Log in or sign up',
};

export default function SignInLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children;
}
