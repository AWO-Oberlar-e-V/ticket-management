"use client";
import { useAuth } from "@clerk/nextjs";

export function useIsAdmin(): boolean {
  const { sessionClaims } = useAuth();

  const role = (sessionClaims?.metadata as { role?: string } | undefined)?.role;
  return role === "admin";
}
