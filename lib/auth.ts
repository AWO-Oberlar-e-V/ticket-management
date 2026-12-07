import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { admin, emailOTP, username } from "better-auth/plugins";
import { adminAc, userAc } from "better-auth/plugins/admin/access";
import { headers } from "next/headers";
import { sendMail } from "@/lib/mail";
import { isManager } from "@/lib/roles";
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
    // Someone who just chose a password by e-mail code does not have to change it again.
    onPasswordReset: async ({ user }) => {
      await prisma.user.update({ where: { id: user.id }, data: { mustChangePassword: false } });
    },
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
      "/email-otp/request-password-reset": { window: 900, max: 5 },
      "/email-otp/reset-password": { window: 900, max: 20 },
    },
  },
  // The e-mail code plugin is only used to reset passwords. Everything else it
  // offers, above all signing in with just a code, is switched off.
  disabledPaths: [
    "/sign-in/email-otp",
    "/forget-password/email-otp",
    "/email-otp/send-verification-otp",
    "/email-otp/check-verification-otp",
    "/email-otp/verify-email",
    "/email-otp/request-email-change",
    "/email-otp/change-email",
    // User management only goes through lib/actions/users.ts, which knows who
    // may manage which role. The library's own HTTP endpoints would not.
    "/admin/ban-user",
    "/admin/create-user",
    "/admin/get-user",
    "/admin/has-permission",
    "/admin/impersonate-user",
    "/admin/list-user-sessions",
    "/admin/list-users",
    "/admin/remove-user",
    "/admin/revoke-user-session",
    "/admin/revoke-user-sessions",
    "/admin/set-role",
    "/admin/set-user-password",
    "/admin/stop-impersonating",
    "/admin/unban-user",
    "/admin/update-user",
  ],
  advanced: {
    ipAddress: {
      // Caddy sets X-Real-IP to the client address. X-Forwarded-For is built from
      // CF-Connecting-IP, which is empty here, so it cannot be used.
      ipAddressHeaders: ["x-real-ip"],
    },
  },
  plugins: [
    username(),
    emailOTP({
      expiresIn: 600, // 10 minutes
      otpLength: 6,
      allowedAttempts: 3,
      storeOTP: "hashed",
      disableSignUp: true,
      async sendVerificationOTP({ email, otp, type }) {
        if (type !== "forget-password" || email.endsWith("@intern.invalid")) return;
        // Not awaited, so the response time does not reveal whether the account exists.
        void sendMail(
          email,
          "Ticketsystem AWO Oberlar: Passwort zurücksetzen",
          `Dein Einmalcode lautet: ${otp}\n\nEr gilt 10 Minuten. Wenn du das Zurücksetzen nicht angefordert hast, ignoriere diese E-Mail.`,
        ).catch((error) => console.error("Password reset mail failed:", error));
      },
    }),
    admin({
      defaultRole: "user",
      roles: { user: userAc, admin: adminAc, itadmin: adminAc },
      adminRoles: ["admin", "itadmin"],
    }),
  ],
});

export type Session = typeof auth.$Infer.Session;

/** Current session, or null. Checks the database, not just the cookie. */
export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

/** True for an active (not banned) admin or IT admin. */
export async function isAdmin(): Promise<boolean> {
  const session = await getSession();
  return Boolean(session && !session.user.banned && isManager(session.user.role));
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
