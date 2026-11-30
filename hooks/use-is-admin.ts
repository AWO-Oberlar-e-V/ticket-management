"use client";
import { authClient } from "@/lib/auth-client";

/** True while the signed-in user is an active admin. Only for showing UI, the server checks again. */
export function useIsAdmin(): boolean {
  const { data } = authClient.useSession();
  return data?.user?.role === "admin" && !data.user.banned;
}
