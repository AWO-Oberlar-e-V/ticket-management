import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Signature for the QR code on a printed ticket.
 *
 * It covers ticket id, customer and number, so a printout stops being valid
 * when the ticket is given to someone else or renumbered. Deleted or
 * refunded tickets are rejected by the database check on the verify page.
 */
function key(): string {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error("BETTER_AUTH_SECRET fehlt");
  return createHmac("sha256", secret).update("ticket-print-v1").digest("hex");
}

type SignedFields = {
  id: string;
  customerId: string;
  ticketNumber: number | null;
};

export function signTicket(ticket: SignedFields): string {
  return createHmac("sha256", key())
    .update(`${ticket.id}|${ticket.customerId}|${ticket.ticketNumber ?? ""}`)
    .digest()
    .subarray(0, 12)
    .toString("base64url");
}

export function isValidSignature(
  ticket: SignedFields,
  signature: string | undefined,
): boolean {
  if (!signature) return false;
  const expected = Buffer.from(signTicket(ticket));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** Address encoded in the QR code. Scanning it requires a staff login. */
export function verifyUrl(ticket: SignedFields): string {
  const base = (process.env.BETTER_AUTH_URL ?? "").replace(/\/$/, "");
  return `${base}/pruefen/${ticket.id}?s=${signTicket(ticket)}`;
}
