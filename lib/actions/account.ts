"use server";

import { auth, clerkClient } from "@clerk/nextjs/server";

/**
 * Records that the user has chosen their own password. Until this marker
 * exists, the middleware keeps them on the password page — so a user created
 * in the Clerk Dashboard is gated automatically, with nothing to set by hand.
 *
 * Deliberately takes no password: the change itself runs client-side against
 * Clerk (`user.updatePassword`), so no plaintext password ever reaches this
 * server — Next.js logs server action arguments in development.
 */
export async function completePasswordChange(): Promise<{ success: boolean; error?: string }> {
	const { userId } = await auth();
	if (!userId) return { success: false, error: "Nicht angemeldet." };

	try {
		const client = await clerkClient();
		const user = await client.users.getUser(userId);
		await client.users.updateUserMetadata(userId, {
			publicMetadata: { ...user.publicMetadata, passwordSetAt: Date.now() },
		});
		return { success: true };
	} catch (error) {
		console.error("Failed to record passwordSetAt:", error);
		return { success: false, error: "Das Passwort wurde geändert, der Status konnte aber nicht aktualisiert werden. Bitte melde dich neu an." };
	}
}
