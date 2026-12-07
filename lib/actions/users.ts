"use server";

import { randomInt } from "node:crypto";
import { APIError } from "better-auth/api";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { auth, getSession } from "@/lib/auth";
import { canManageRole, isManager, ROLES, type Role, toRole } from "@/lib/roles";
import prisma from "@/prisma/client";

export type UserRow = {
  id: string;
  name: string;
  username: string | null;
  email: string;
  role: string;
  banned: boolean;
  mustChangePassword: boolean;
  createdAt: string;
  lastLogin: string | null;
};

type Result<T = object> =
  | ({ success: true } & T)
  | { success: false; error: string };

const USERNAME_PATTERN = /^[a-z0-9._-]{3,32}$/;
const PLACEHOLDER_DOMAIN = "intern.invalid";

// Without these letters, a password read over the phone or from paper stays readable.
const PASSWORD_ALPHABET =
  "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function temporaryPassword(length = 12): string {
  let out = "";
  for (let i = 0; i < length; i++)
    out += PASSWORD_ALPHABET[randomInt(PASSWORD_ALPHABET.length)];
  return out;
}

function errorMessage(error: unknown): string {
  if (error instanceof APIError) {
    // Known cases get a clear German text, everything else the library's own message.
    if (error.status === "FORBIDDEN")
      return "Keine Berechtigung für diese Aktion.";
    if (error.status === "UNAUTHORIZED") return "Bitte melde dich erneut an.";
    return error.message || "Die Aktion konnte nicht ausgeführt werden.";
  }
  console.error("User management failed:", error);
  return "Die Aktion konnte nicht ausgeführt werden.";
}

/** Returns the signed-in admin or IT admin, or an error result for everyone else. */
type Gate = { user: { id: string; role: Role } } | { error: string };

const FORBIDDEN_ROLE = "Als Admin kannst du nur Verkäufer verwalten.";

async function requireAdmin(): Promise<Gate> {
  const session = await getSession();
  if (!session || session.user.banned || !isManager(session.user.role)) {
    return { error: "Keine Berechtigung für diese Aktion." };
  }
  return { user: { id: session.user.id, role: toRole(session.user.role) } };
}

async function activeItAdminCount(exceptId?: string): Promise<number> {
  return prisma.user.count({
    where: {
      role: "itadmin",
      banned: false,
      ...(exceptId ? { id: { not: exceptId } } : {}),
    },
  });
}

function normalizeUsername(value: string): string | null {
  const normalized = value.trim().toLowerCase();
  return USERNAME_PATTERN.test(normalized) ? normalized : null;
}

async function usernameTaken(username: string, exceptId?: string) {
  const found = await prisma.user.findFirst({
    where: { username, ...(exceptId ? { id: { not: exceptId } } : {}) },
    select: { id: true },
  });
  return Boolean(found);
}

async function emailTaken(email: string, exceptId?: string) {
  const found = await prisma.user.findFirst({
    where: { email, ...(exceptId ? { id: { not: exceptId } } : {}) },
    select: { id: true },
  });
  return Boolean(found);
}

export async function listUsers(): Promise<Result<{ users: UserRow[] }>> {
  const gate = await requireAdmin();
  if ("error" in gate) return { success: false, error: gate.error };

  const users = await prisma.user.findMany({
    orderBy: [{ role: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      username: true,
      email: true,
      role: true,
      banned: true,
      mustChangePassword: true,
      createdAt: true,
      sessions: {
        select: { createdAt: true },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  return {
    success: true,
    users: users.map((u) => ({
      id: u.id,
      name: u.name,
      username: u.username,
      email: u.email,
      role: u.role,
      banned: u.banned,
      mustChangePassword: u.mustChangePassword,
      createdAt: u.createdAt.toISOString(),
      lastLogin: u.sessions[0]?.createdAt.toISOString() ?? null,
    })),
  };
}

export type UserInput = {
  name: string;
  username: string;
  email?: string;
  role: Role;
};

type Valid =
  | { name: string; username: string; email: string; role: Role }
  | { error: string };

function validateInput(input: UserInput): Valid {
  const name = input.name.trim();
  if (!name) return { error: "Bitte einen Namen eingeben." };
  const username = normalizeUsername(input.username);
  if (!username) {
    return {
      error:
        "Benutzername: 3 bis 32 Zeichen, nur Buchstaben, Ziffern, Punkt, Minus oder Unterstrich.",
    };
  }
  const email =
    input.email?.trim().toLowerCase() || `${username}@${PLACEHOLDER_DOMAIN}`;
  if (!email.includes("@"))
    return { error: "Bitte eine gültige E-Mail-Adresse eingeben." };
  if (!ROLES.includes(input.role))
    return { error: "Unbekannte Rolle." };
  return { name, username, email, role: input.role };
}

export async function createUser(
  input: UserInput,
): Promise<Result<{ temporaryPassword: string }>> {
  const gate = await requireAdmin();
  if ("error" in gate) return { success: false, error: gate.error };

  const valid = validateInput(input);
  if ("error" in valid) return { success: false, error: valid.error };

  if (!canManageRole(gate.user.role, valid.role)) return { success: false, error: FORBIDDEN_ROLE };

  if (await usernameTaken(valid.username))
    return { success: false, error: "Dieser Benutzername ist schon vergeben." };
  if (await emailTaken(valid.email))
    return {
      success: false,
      error: "Diese E-Mail-Adresse ist schon vergeben.",
    };

  const password = temporaryPassword();
  try {
    await auth.api.createUser({
      headers: await headers(),
      body: {
        email: valid.email,
        password,
        name: valid.name,
        role: valid.role,
        data: {
          username: valid.username,
          displayUsername: input.username.trim(),
          mustChangePassword: true,
        },
      },
    });
  } catch (error) {
    return { success: false, error: errorMessage(error) };
  }

  revalidatePath("/benutzer");
  return { success: true, temporaryPassword: password };
}

export async function updateUser(
  id: string,
  input: UserInput,
): Promise<Result> {
  const gate = await requireAdmin();
  if ("error" in gate) return { success: false, error: gate.error };

  const valid = validateInput(input);
  if ("error" in valid) return { success: false, error: valid.error };

  const current = await prisma.user.findUnique({
    where: { id },
    select: { role: true, banned: true, username: true, email: true },
  });
  if (!current) return { success: false, error: "Benutzer nicht gefunden." };
  if (!canManageRole(gate.user.role, current.role) || !canManageRole(gate.user.role, valid.role))
    return { success: false, error: FORBIDDEN_ROLE };

  if (await usernameTaken(valid.username, id))
    return { success: false, error: "Dieser Benutzername ist schon vergeben." };
  if (await emailTaken(valid.email, id))
    return {
      success: false,
      error: "Diese E-Mail-Adresse ist schon vergeben.",
    };

  const demoting = current.role === "itadmin" && valid.role !== "itadmin";
  if (demoting && id === gate.user.id)
    return {
      success: false,
      error: "Du kannst dir selbst die IT-Admin-Rolle nicht entziehen.",
    };
  if (demoting && !current.banned && (await activeItAdminCount(id)) === 0) {
    return {
      success: false,
      error: "Mindestens ein aktiver IT-Admin muss bleiben.",
    };
  }

  try {
    const h = await headers();
    await auth.api.adminUpdateUser({
      headers: h,
      body: {
        userId: id,
        data: {
          name: valid.name,
          // Better Auth reports an unchanged username as "already taken", so
          // username and e-mail are only sent when they really change.
          ...(valid.email !== current.email ? { email: valid.email } : {}),
          ...(valid.username !== current.username
            ? { username: valid.username, displayUsername: input.username.trim() }
            : {}),
        },
      },
    });
    if (current.role !== valid.role) {
      await auth.api.setRole({
        headers: h,
        body: { userId: id, role: valid.role },
      });
    }
  } catch (error) {
    return { success: false, error: errorMessage(error) };
  }

  revalidatePath("/benutzer");
  return { success: true };
}

/** Sets a new temporary password. The user must choose their own at next sign-in. */
export async function resetPassword(
  id: string,
): Promise<Result<{ temporaryPassword: string }>> {
  const gate = await requireAdmin();
  if ("error" in gate) return { success: false, error: gate.error };

  const target = await prisma.user.findUnique({ where: { id }, select: { role: true } });
  if (!target) return { success: false, error: "Benutzer nicht gefunden." };
  if (!canManageRole(gate.user.role, target.role)) return { success: false, error: FORBIDDEN_ROLE };

  const password = temporaryPassword();
  try {
    const h = await headers();
    await auth.api.setUserPassword({
      headers: h,
      body: { userId: id, newPassword: password },
    });
    await auth.api.adminUpdateUser({
      headers: h,
      body: { userId: id, data: { mustChangePassword: true } },
    });
    await auth.api.revokeUserSessions({ headers: h, body: { userId: id } });
  } catch (error) {
    return { success: false, error: errorMessage(error) };
  }

  revalidatePath("/benutzer");
  return { success: true, temporaryPassword: password };
}

export async function setBanned(id: string, banned: boolean): Promise<Result> {
  const gate = await requireAdmin();
  if ("error" in gate) return { success: false, error: gate.error };

  if (id === gate.user.id)
    return { success: false, error: "Du kannst dich nicht selbst sperren." };

  const target = await prisma.user.findUnique({
    where: { id },
    select: { role: true, banned: true },
  });
  if (!target) return { success: false, error: "Benutzer nicht gefunden." };
  if (!canManageRole(gate.user.role, target.role)) return { success: false, error: FORBIDDEN_ROLE };

  if (
    banned &&
    target.role === "itadmin" &&
    !target.banned &&
    (await activeItAdminCount(id)) === 0
  ) {
    return {
      success: false,
      error: "Mindestens ein aktiver IT-Admin muss bleiben.",
    };
  }

  try {
    const h = await headers();
    if (banned) {
      await auth.api.banUser({ headers: h, body: { userId: id } });
      await auth.api.revokeUserSessions({ headers: h, body: { userId: id } });
    } else {
      await auth.api.unbanUser({ headers: h, body: { userId: id } });
    }
  } catch (error) {
    return { success: false, error: errorMessage(error) };
  }

  revalidatePath("/benutzer");
  return { success: true };
}

export async function deleteUser(id: string): Promise<Result> {
  const gate = await requireAdmin();
  if ("error" in gate) return { success: false, error: gate.error };

  if (id === gate.user.id)
    return {
      success: false,
      error: "Du kannst dein eigenes Konto nicht löschen.",
    };

  const target = await prisma.user.findUnique({
    where: { id },
    select: { role: true, banned: true },
  });
  if (!target) return { success: false, error: "Benutzer nicht gefunden." };
  if (!canManageRole(gate.user.role, target.role)) return { success: false, error: FORBIDDEN_ROLE };

  if (
    target.role === "itadmin" &&
    !target.banned &&
    (await activeItAdminCount(id)) === 0
  ) {
    return {
      success: false,
      error: "Mindestens ein aktiver IT-Admin muss bleiben.",
    };
  }

  try {
    await auth.api.removeUser({
      headers: await headers(),
      body: { userId: id },
    });
  } catch (error) {
    return { success: false, error: errorMessage(error) };
  }

  revalidatePath("/benutzer");
  return { success: true };
}
