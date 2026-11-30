import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { admin, username } from "better-auth/plugins";
import { headers } from "next/headers";
import prisma from "@/prisma/client";

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    // Accounts are only created by an admin (or the start-up bootstrap),
    // never by a visitor.
    disableSignUp: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    // A password reset by an admin ends all sessions of that user.
    revokeSessionsOnPasswordReset: true,
  },
  user: {
    additionalFields: {
      // Set by admins when they hand out a password. Only the server writes it
      // (input: false), so the user cannot clear it through the API.
      mustChangePassword: {
        type: "boolean",
        defaultValue: false,
        input: false,
      },
    },
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    customRules: {
      // Brute-force protection on the login. The counter is per client IP, and
      // several staff members often share one office IP, so the limit is
      // deliberately not tight: 20 sign-ins per 15 minutes per IP and path.
      "/sign-in/email": { window: 900, max: 20 },
      "/sign-in/username": { window: 900, max: 20 },
    },
  },
  advanced: {
    ipAddress: {
      // Caddy sets X-Real-IP to the client address. X-Forwarded-For is built from
      // CF-Connecting-IP, which is empty here, so it cannot be used.
      ipAddressHeaders: ["x-real-ip"],
    },
  },
  plugins: [
    username(),
    admin({
      defaultRole: "user",
      adminRoles: ["admin"],
    }),
  ],
});

export type Session = typeof auth.$Infer.Session;

/** Current session, or null. Checks the database, not just the cookie. */
export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

/** True only for an active (not banned) admin. */
export async function isAdmin(): Promise<boolean> {
  const session = await getSession();
  return session?.user.role === "admin" && !session.user.banned;
}

/** Display name of the signed-in user, or null. Used to record who did an action. */
export async function getCurrentUserName(): Promise<string | null> {
  try {
    const session = await getSession();
    if (!session) return null;
    return (
      session.user.name?.trim() ||
      session.user.username ||
      session.user.email ||
      null
    );
  } catch (error) {
    console.error("Failed to resolve current user name:", error);
    return null;
  }
}
