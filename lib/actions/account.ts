"use server";

import { getSession } from "@/lib/auth";
import prisma from "@/prisma/client";

/**
 * Clears the "must change password" flag after the user has set their own
 * password. The password change itself runs client-side through Better Auth
 * (authClient.changePassword), so no plaintext password reaches this server.
 */
export async function completePasswordChange(): Promise<{
  success: boolean;
  error?: string;
}> {
  const session = await getSession();
  if (!session) return { success: false, error: "Nicht angemeldet." };

  try {
    await prisma.user.update({
      where: { id: session.user.id },
      data: { mustChangePassword: false },
    });
    return { success: true };
  } catch (error) {
    console.error("Failed to clear mustChangePassword:", error);
    return {
      success: false,
      error:
        "Das Passwort wurde geändert, der Status konnte aber nicht aktualisiert werden. Bitte melde dich neu an.",
    };
  }
}
