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

/** 32 characters without the easily confused I, O, 0 and 1. */
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 16; // 80 bits

/** The unique code of a ticket: in the QR code and, grouped, printed below it. */
export function signTicket(ticket: SignedFields): string {
  const digest = createHmac("sha256", key())
    .update(`${ticket.id}|${ticket.customerId}|${ticket.ticketNumber ?? ""}`)
    .digest();
  // 256 is a multiple of 32, so every character is equally likely.
  return Array.from(
    digest.subarray(0, CODE_LENGTH),
    (byte) => ALPHABET[byte % ALPHABET.length],
  ).join("");
}

/** Code as people read it: ABCD-EFGH-JKLM-NPQR. */
export function readableCode(ticket: SignedFields): string {
  return (signTicket(ticket).match(/.{4}/g) ?? []).join("-");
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

/** Address encoded in the QR code. The page is public. */
export function verifyUrl(ticket: SignedFields): string {
  const base = (process.env.BETTER_AUTH_URL ?? "").replace(/\/$/, "");
  return `${base}/pruefen/${ticket.id}?s=${signTicket(ticket)}`;
}
