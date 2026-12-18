import { mongodbAdapter } from '@better-auth/mongo-adapter';
import { betterAuth } from 'better-auth';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { nextCookies } from 'better-auth/next-js';
import { jwt } from 'better-auth/plugins';
import { MongoClient, ObjectId, type Db } from 'mongodb';

/**
 * Better Auth server configuration for Darul Shifa Doctor Portal.
 *
 * - MongoDB adapter on the SAME Atlas cluster/DATABASE_URL as the Express server
 *   (the `user`, `session`, `account`, `verification` and `jwks` collections).
 * - Email + password with the portal rule: min 6 chars, 1 uppercase, 1 lowercase.
 * - Google OAuth (enabled when GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET are set).
 * - JWT plugin: tokens carry `role` (user | operator | admin) and `status` claims,
 *   and public keys are published at /api/auth/jwks for the server's jose check.
 * - additionalFields mirror the server UserDoc: role, phone, bio, isVerified, isSuspended.
 */

function resolveAuthBaseUrl(): string {
  const configured = process.env.BETTER_AUTH_URL?.trim();
  if (configured) return configured.replace(/\/+$/, '');
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return 'http://localhost:3000';
}

export const AUTH_BASE_URL = resolveAuthBaseUrl();

// Fallback only keeps local builds working; production must set BETTER_AUTH_SECRET.
const AUTH_SECRET =
  process.env.BETTER_AUTH_SECRET?.trim() ||
  'darul-shifa-development-only-secret-change-before-deploy';

const DATABASE_URL =
  process.env.DATABASE_URL?.trim() || 'mongodb://127.0.0.1:27017/darul-shifa';

type AuthGlobal = typeof globalThis & {
  __darulShifaAuthMongoClient?: MongoClient;
  __darulShifaAuthDb?: Db;
};

const authGlobal = globalThis as AuthGlobal;

function getMongoClient(): MongoClient {
  if (!authGlobal.__darulShifaAuthMongoClient) {
    authGlobal.__darulShifaAuthMongoClient = new MongoClient(DATABASE_URL);
  }
  return authGlobal.__darulShifaAuthMongoClient;
}

function getAuthDb(): Db {
  if (!authGlobal.__darulShifaAuthDb) {
    authGlobal.__darulShifaAuthDb = getMongoClient().db();
  }
  return authGlobal.__darulShifaAuthDb;
}

const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

const socialProviders =
  googleClientId && googleClientSecret
    ? {
        google: {
          clientId: googleClientId,
          clientSecret: googleClientSecret,
        },
      }
    : undefined;

const PASSWORD_RULE_MESSAGE =
  'Password must be at least 6 characters long and include at least one uppercase letter and one lowercase letter.';

function passwordMeetsPolicy(password: unknown): boolean {
  return (
    typeof password === 'string' &&
    password.length >= 6 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password)
  );
}

const ALLOWED_SIGNUP_ROLES = new Set(['user', 'operator']);

function readSuspendedFlag(value: unknown): boolean {
  return value === true;
}

export const auth = betterAuth({
  appName: 'Darul Shifa Doctor Portal',
  baseURL: AUTH_BASE_URL,
  secret: AUTH_SECRET,
  trustedOrigins: [AUTH_BASE_URL],

  database: mongodbAdapter(getAuthDb(), { client: getMongoClient() }),

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
    maxPasswordLength: 128,
    autoSignIn: true,
  },

  ...(socialProviders ? { socialProviders } : {}),

  user: {
    additionalFields: {
      role: {
        type: 'string',
        required: false,
        defaultValue: 'user',
        input: true,
      },
      phone: {
        type: 'string',
        required: false,
        input: true,
      },
      bio: {
        type: 'string',
        required: false,
        input: true,
      },
      isVerified: {
        type: 'boolean',
        required: false,
        defaultValue: false,
        input: false,
      },
      isSuspended: {
        type: 'boolean',
        required: false,
        defaultValue: false,
        input: false,
      },
    },
  },

  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      const body = (ctx.body ?? {}) as {
        password?: unknown;
        newPassword?: unknown;
      };

      if (ctx.path === '/sign-up/email' && !passwordMeetsPolicy(body.password)) {
        throw new APIError('BAD_REQUEST', { message: PASSWORD_RULE_MESSAGE });
      }

      if (
        (ctx.path === '/reset-password' || ctx.path === '/change-password') &&
        body.newPassword !== undefined &&
        !passwordMeetsPolicy(body.newPassword)
      ) {
        throw new APIError('BAD_REQUEST', { message: PASSWORD_RULE_MESSAGE });
      }
    }),
  },

  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const requestedRole =
            typeof user.role === 'string' ? user.role : 'user';

          // Patients (user) and doctors/clinics (operator) may self-register.
          // Admins are provisioned by seed/another admin and can never self-elevate.
          if (!ALLOWED_SIGNUP_ROLES.has(requestedRole)) {
            throw new APIError('BAD_REQUEST', {
              message: 'New accounts can only register as a patient or a doctor/clinic.',
            });
          }

          return {
            data: {
              ...user,
              role: requestedRole,
              isVerified: false,
              isSuspended: false,
            },
          };
        },
      },
    },
    session: {
      create: {
        before: async (session) => {
          const userId = session.userId;
          if (!ObjectId.isValid(userId)) return;

          const dbUser = await getAuthDb()
            .collection<{ isSuspended?: boolean }>('user')
            .findOne(
              { _id: new ObjectId(userId) },
              { projection: { isSuspended: 1 } },
            );

          if (readSuspendedFlag(dbUser?.isSuspended)) {
            throw new APIError('FORBIDDEN', {
              message:
                'Your account has been suspended. Please contact Darul Shifa support.',
            });
          }
        },
      },
    },
  },

  plugins: [
    jwt({
      jwt: {
        issuer: AUTH_BASE_URL,
        audience: AUTH_BASE_URL,
        expirationTime: '7d',
        definePayload: ({ user }) => ({
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role ?? 'user',
          status: user.isSuspended ? 'suspended' : 'active',
          isSuspended: Boolean(user.isSuspended),
          isVerified: Boolean(user.isVerified),
        }),
      },
    }),
    // Must stay last: lets Better Auth set cookies from Next.js server actions.
    nextCookies(),
  ],
});

export type Auth = typeof auth;
