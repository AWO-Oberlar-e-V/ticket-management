import { auth, currentUser } from "@clerk/nextjs/server";

export async function isAdmin(): Promise<boolean> {
	const { sessionClaims } = await auth();
	const role = (sessionClaims?.metadata as { role?: string } | undefined)?.role;
	return role === "admin";
}

/**
 * Display name of the currently signed-in user, or null if unauthenticated.
 * This is auxiliary metadata, so a Clerk lookup failure degrades to null
 * rather than throwing and breaking the action that records it.
 */
export async function getCurrentUserName(): Promise<string | null> {
	try {
		const user = await currentUser();
		if (!user) return null;
		const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
		return fullName || user.username || user.emailAddresses[0]?.emailAddress || null;
	} catch (error) {
		console.error("Failed to resolve current user name:", error);
		return null;
	}
}
