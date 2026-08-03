import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isPublicRoute = createRouteMatcher(["/sign-in(.*)", "/api/cleanup(.*)"]);
const isPasswordChangeRoute = createRouteMatcher(["/passwort-aendern"]);

export default clerkMiddleware(async (auth, req) => {
	if (isPublicRoute(req)) return;

	const { sessionClaims } = await auth.protect();

	// Users created by an admin start with a temporary password. They stay
	// locked to the password page until they have set one of their own.
	if (sessionClaims?.metadata?.mustChangePassword && !isPasswordChangeRoute(req)) {
		return NextResponse.redirect(new URL("/passwort-aendern", req.url));
	}
});

export const config = {
	matcher: [
		// Skip Next.js internals and all static files, unless found in search params
		"/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
		// Always run for API routes
		"/(api|trpc)(.*)",
	],
};
