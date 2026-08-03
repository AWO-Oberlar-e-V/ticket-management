"use server";

import { auth, clerkClient } from "@clerk/nextjs/server";
import { isClerkAPIResponseError } from "@clerk/nextjs/errors";

type ChangePasswordResult = { success: true } | { success: false; field?: "currentPassword" | "newPassword"; error: string };

/**
 * Sets a new password for the signed-in user and clears the
 * `mustChangePassword` flag that the middleware gates on.
 *
 * Everything happens server-side and in one step so the flag can never be
 * cleared without proving knowledge of the current password.
 */
export async function changeOwnPassword(currentPassword: string, newPassword: string): Promise<ChangePasswordResult> {
	const { userId, sessionId } = await auth();
	if (!userId) return { success: false, error: "Nicht angemeldet." };

	if (newPassword.length < 8) {
		return { success: false, field: "newPassword", error: "Das Passwort muss mindestens 8 Zeichen lang sein." };
	}
	if (newPassword === currentPassword) {
		return { success: false, field: "newPassword", error: "Das neue Passwort muss sich vom aktuellen unterscheiden." };
	}

	const client = await clerkClient();

	try {
		await client.users.verifyPassword({ userId, password: currentPassword });
	} catch {
		return { success: false, field: "currentPassword", error: "Das aktuelle Passwort ist nicht korrekt." };
	}

	try {
		await client.users.updateUser(userId, { password: newPassword });
	} catch (error) {
		if (isClerkAPIResponseError(error)) {
			const first = error.errors[0];
			return { success: false, field: "newPassword", error: first?.longMessage || first?.message || "Passwort konnte nicht gesetzt werden." };
		}
		console.error("Failed to update password:", error);
		return { success: false, error: "Passwort konnte nicht gesetzt werden." };
	}

	// Any session that was opened with the temporary password is now stale.
	// Best-effort: a failure here must not undo the password change.
	try {
		const sessions = await client.sessions.getSessionList({ userId, status: "active" });
		await Promise.all(sessions.data.filter((session) => session.id !== sessionId).map((session) => client.sessions.revokeSession(session.id)));
	} catch (error) {
		console.error("Failed to revoke other sessions:", error);
	}

	try {
		const user = await client.users.getUser(userId);
		await client.users.updateUserMetadata(userId, {
			publicMetadata: { ...user.publicMetadata, mustChangePassword: false },
		});
	} catch (error) {
		console.error("Failed to clear mustChangePassword flag:", error);
		return { success: false, error: "Passwort wurde geändert, der Status konnte aber nicht aktualisiert werden. Bitte melde dich neu an." };
	}

	return { success: true };
}
