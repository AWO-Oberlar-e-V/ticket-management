export {};
declare global {
	interface CustomJwtSessionClaims {
		/** `passwordSetAt` is absent until the user has chosen their own password. */
		metadata?: { role?: "admin" | "staff"; passwordSetAt?: number };
	}
}
