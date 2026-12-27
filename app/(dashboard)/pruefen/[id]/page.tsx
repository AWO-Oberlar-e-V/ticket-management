import { CheckInButton } from "@/components/event/check-in-button";
import { isValidSignature } from "@/lib/ticket-signature";
import prisma from "@/prisma/client";

export const dynamic = "force-dynamic";

type Verdict =
  | { kind: "invalid"; reason: string }
  | { kind: "used" }
  | { kind: "valid" };

function formatDateTime(date: Date): string {
  return date.toLocaleString("de-DE", {
    timeZone: "Europe/Berlin",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function CheckTicketPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ s?: string }>;
}) {
  const { id } = await params;
  const { s } = await searchParams;

  const ticket = await prisma.ticket.findUnique({
    where: { id },
    include: { customer: true, event: true, ticketType: true },
  });

  let verdict: Verdict;
  if (!ticket) {
    verdict = {
      kind: "invalid",
      reason: "Dieses Ticket gibt es nicht (mehr).",
    };
  } else if (!isValidSignature(ticket, s)) {
    verdict = {
      kind: "invalid",
      reason:
        "Der Code passt nicht zum Ticket. Es wurde verändert, einem anderen Kunden zugewiesen oder neu nummeriert, oder der Ausdruck ist gefälscht.",
    };
  } else if (ticket.status !== "active") {
    verdict = { kind: "invalid", reason: "Das Ticket wurde zurückgegeben." };
  } else if (ticket.paymentStatus !== "PAID") {
    verdict = { kind: "invalid", reason: "Das Ticket ist nicht bezahlt." };
  } else if (ticket.checkedInAt) {
    verdict = { kind: "used" };
  } else {
    verdict = { kind: "valid" };
  }

  const tone = {
    valid: "bg-green-600",
    used: "bg-yellow-500",
    invalid: "bg-red-600",
  }[verdict.kind];
  const title = {
    valid: "Gültig",
    used: "Bereits eingelöst",
    invalid: "Ungültig",
  }[verdict.kind];

  // Details are shown only when the signature matches, so a forged link
  // cannot be used to look up customer names.
  const showDetails = Boolean(ticket && isValidSignature(ticket, s));

  return (
    <div className="mx-auto max-w-md space-y-4">
      <div className={`${tone} rounded-xl p-6 text-center text-white`}>
        <p className="text-4xl font-bold">{title}</p>
        {verdict.kind === "invalid" && (
          <p className="mt-2 text-sm">{verdict.reason}</p>
        )}
        {verdict.kind === "used" && ticket?.checkedInAt && (
          <p className="mt-2 text-sm">
            am {formatDateTime(ticket.checkedInAt)}
            {ticket.checkedInBy ? ` von ${ticket.checkedInBy}` : ""}
          </p>
        )}
      </div>

      {ticket && showDetails && (
        <div className="space-y-1 rounded-xl border p-5">
          <p className="text-sm text-muted-foreground">Fahrt / Veranstaltung</p>
          <p className="text-xl font-semibold">{ticket.event.title}</p>
          <p className="pt-3 text-sm text-muted-foreground">Ticket-Nr.</p>
          <p className="text-4xl font-bold">{ticket.ticketNumber}</p>
          <p className="pt-3 text-sm text-muted-foreground">Name</p>
          <p className="text-2xl font-semibold">
            {ticket.customer.firstName} {ticket.customer.lastName}
            {ticket.customer.parentId ? " (Kind)" : ""}
          </p>
          <p className="pt-3 text-sm text-muted-foreground">Ticketart</p>
          <p>{ticket.ticketType.name}</p>
        </div>
      )}

      {verdict.kind === "valid" && ticket && (
        <CheckInButton ticketId={ticket.id} />
      )}
    </div>
  );
}
