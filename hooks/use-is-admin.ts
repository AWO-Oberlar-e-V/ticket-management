"use client";
import { authClient } from "@/lib/auth-client";
import { isManager } from "@/lib/roles";

/** True while the signed-in user is an active admin or IT admin. Only for showing UI, the server checks again. */
export function useIsAdmin(): boolean {
  const { data } = authClient.useSession();
  return Boolean(data?.user && !data.user.banned && isManager(data.user.role));
}
