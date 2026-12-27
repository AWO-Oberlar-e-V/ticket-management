import type { Metadata } from "next";
import { Logo } from "@/components/logo";
import { isValidSignature, readableCode } from "@/lib/ticket-signature";
import prisma from "@/prisma/client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "AWO Oberlar | Kartenprüfung",
  robots: { index: false, follow: false },
};

/**
 * Public page behind the QR code. It must never show personal data: anyone
 * holding a ticket (or a photo of one) can open it. Number, trip and code are
 * shown only for a valid ticket, so they can be compared with the printout.
 */
export default async function CheckTicketPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ s?: string | string[] }>;
}) {
  const { id } = await params;
  const { s } = await searchParams;

  const ticket = await prisma.ticket.findUnique({
    where: { id },
    select: {
      id: true,
      customerId: true,
      ticketNumber: true,
      status: true,
      paymentStatus: true,
      event: { select: { title: true, date: true } },
    },
  });

  const valid =
    ticket !== null &&
    typeof s === "string" &&
    isValidSignature(ticket, s) &&
    ticket.status === "active" &&
    ticket.paymentStatus === "PAID";

  return (
    <main className="mx-auto flex min-h-svh max-w-md flex-col items-center justify-center gap-6 p-6">
      <Logo />
      <div
        className={`${valid ? "bg-green-700" : "bg-red-700"} w-full rounded-xl p-8 text-center text-white`}
      >
        <p className="text-5xl font-bold">{valid ? "Gültig" : "Ungültig"}</p>
        <p className="mt-3">
          {valid
            ? "Diese Karte ist gültig."
            : "Diese Karte ist nicht gültig. Bitte wende dich an die AWO Oberlar."}
        </p>
      </div>
      {valid && (
        <div className="text-center">
          <p className="text-4xl font-bold">Nr. {ticket.ticketNumber}</p>
          <p className="mt-2 text-xl font-semibold">{ticket.event.title}</p>
          <p className="text-muted-foreground">
            {ticket.event.date.toLocaleDateString("de-DE", {
              timeZone: "Europe/Berlin",
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
            })}
          </p>
          <p className="mt-4 font-mono">{readableCode(ticket)}</p>
        </div>
      )}
    </main>
  );
}
