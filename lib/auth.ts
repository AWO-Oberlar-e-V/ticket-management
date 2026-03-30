import { auth } from "@clerk/nextjs/server";

export async function isAdmin(): Promise<boolean> {
	const { sessionClaims } = await auth();
	const role = (sessionClaims?.metadata as { role?: string } | undefined)?.role;
	return role === "admin";
}
