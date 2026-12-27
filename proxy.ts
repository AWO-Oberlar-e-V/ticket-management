import { type NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";

// Routes that work without a session.
const PUBLIC_PREFIXES = ["/sign-in", "/passwort-vergessen", "/api/auth", "/api/cleanup", "/pruefen"];
const PASSWORD_CHANGE_PATH = "/passwort-aendern";

function isPublic(pathname: string) {
  return PUBLIC_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export default async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (isPublic(pathname)) return NextResponse.next();

  // The session is checked against the database, not just the cookie: a forged
  // or revoked cookie must not get past this point.
  const session = await auth.api.getSession({ headers: req.headers });

  if (!session || session.user.banned) {
    const signIn = new URL("/sign-in", req.url);
    if (pathname !== "/")
      signIn.searchParams.set("redirect", `${pathname}${search}`);
    return NextResponse.redirect(signIn);
  }

  // Users handed a password by an admin must choose their own first.
  if (session.user.mustChangePassword && pathname !== PASSWORD_CHANGE_PATH) {
    return NextResponse.redirect(new URL(PASSWORD_CHANGE_PATH, req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
