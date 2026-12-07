/**
 * The three roles. The stored value "user" is the seller, so existing accounts
 * and the library's default role need no migration.
 */
export type Role = "user" | "admin" | "itadmin";

export const ROLES: Role[] = ["user", "admin", "itadmin"];

export const ROLE_LABELS: Record<Role, string> = {
  user: "Verkäufer",
  admin: "Admin",
  itadmin: "IT-Admin",
};

export const toRole = (role: string | null | undefined): Role =>
  ROLES.includes(role as Role) ? (role as Role) : "user";

/** Admins and IT admins: events, ticket types, deleting, user management. */
export const isManager = (role: string | null | undefined) => role === "admin" || role === "itadmin";

/** Who may create, change, lock or delete an account with the target role. */
export const canManageRole = (actor: Role, target: string) =>
  actor === "itadmin" || (actor === "admin" && toRole(target) === "user");
