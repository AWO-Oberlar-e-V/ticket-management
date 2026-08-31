import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { payment_method, payment_status } from "./generated/prisma";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
  }).format(amount);
}

export const PAYMENT_STATUS_LABELS: Record<payment_status, string> = {
	RESERVED: "Reserviert",
	PAID: "Bezahlt",
};

export const PAYMENT_METHOD_LABELS: Record<payment_method, string> = {
	CASH: "Bar",
	CARD: "EC-/Kartenzahlung",
	PAYPAL: "PayPal",
};

export const PAYMENT_METHOD_OPTIONS = (
	Object.keys(PAYMENT_METHOD_LABELS) as payment_method[]
).map((value) => ({ value, label: PAYMENT_METHOD_LABELS[value] }));

/** "Bezahlt · Bar" bzw. "Reserviert" – für Badges, Tabellen und den PDF-Export. */
export function formatPayment(status: payment_status, method: payment_method | null): string {
	if (status !== "PAID") return PAYMENT_STATUS_LABELS[status];
	return method ? `${PAYMENT_STATUS_LABELS.PAID} · ${PAYMENT_METHOD_LABELS[method]}` : PAYMENT_STATUS_LABELS.PAID;
}
