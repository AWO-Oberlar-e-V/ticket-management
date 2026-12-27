import { getSession } from "@/lib/auth";
import prisma from "@/prisma/client";

/** Title photo of an event, for the edit form and the printed ticket. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session || session.user.banned) {
    return new Response(null, { status: 401 });
  }
  const { id } = await params;
  const image = await prisma.eventImage.findUnique({ where: { eventId: id } });
  if (!image) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(image.data), {
    headers: {
      "Content-Type": "image/jpeg",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-cache",
    },
  });
}
