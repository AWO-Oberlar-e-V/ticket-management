import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import prisma from "@/prisma/client";

/**
 * Creates the first admin on start-up, if no admin exists yet and the
 * environment provides INITIAL_ADMIN_USERNAME and INITIAL_ADMIN_PASSWORD.
 *
 * Written directly with Prisma instead of through the auth API, because the
 * API deliberately refuses to create users for anonymous callers. The account
 * is marked "must change password", so the password from the environment only
 * works once. Remove both variables afterwards.
 */
export async function ensureInitialAdmin(): Promise<void> {
  const username = process.env.INITIAL_ADMIN_USERNAME?.trim();
  const password = process.env.INITIAL_ADMIN_PASSWORD;
  if (!username || !password) return;

  const existingAdmins = await prisma.user.count({ where: { role: "admin" } });
  if (existingAdmins > 0) return;

  const normalized = username.toLowerCase();
  const userId = randomUUID();
  const email = `${normalized}@intern.invalid`;

  await prisma.$transaction(async (tx) => {
    await tx.user.create({
      data: {
        id: userId,
        name: username,
        email,
        username: normalized,
        displayUsername: username,
        role: "admin",
        mustChangePassword: true,
      },
    });
    await tx.account.create({
      data: {
        id: randomUUID(),
        accountId: userId,
        providerId: "credential",
        userId,
        password: await hashPassword(password),
      },
    });
  });
  console.info(`Initialer Admin "${normalized}" angelegt.`);
}
