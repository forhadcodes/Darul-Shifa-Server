'use client';

import { createAuthClient } from 'better-auth/react';
import {
  inferAdditionalFields,
  jwtClient,
} from 'better-auth/client/plugins';
import type { auth } from './auth';

/**
 * Better Auth browser client.
 * Uses the current origin automatically (http://localhost:3000 locally,
 * https://darul-shifa.vercel.app in production).
 */
export const authClient = createAuthClient({
  plugins: [inferAdditionalFields<typeof auth>(), jwtClient()],
});

export const { signIn, signUp, signOut, useSession, getSession } = authClient;

export type Session = typeof authClient.$Infer.Session;
export type SessionUser = Session['user'];
