import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isPublicRoute = createRouteMatcher(["/sign-in(.*)", "/api/cleanup(.*)"]);
const isPasswordChangeRoute = createRouteMatcher(["/passwort-aendern"]);

export default clerkMiddleware(async (auth, req) => {
	if (isPublicRoute(req)) return;

	const { sessionClaims } = await auth.protect();

	// Gated on the absence of the marker, not on a flag someone has to remember
	// to set: a freshly created user has no metadata at all and is locked to the
	// password page until they have chosen a password of their own.
	if (!sessionClaims?.metadata?.passwordSetAt && !isPasswordChangeRoute(req)) {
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
