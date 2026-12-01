import { Badge } from "@/components/ui/badge";
import type { payment_method, payment_status } from "@/lib/generated/prisma";
import { formatPayment } from "@/lib/utils";

/**
 * Shows the payment state of a ticket. Sits next to the ticket status badge
 * (Aktiv/Rückgabe), which tracks a different dimension.
 */
export function PaymentBadge({
  paymentStatus,
  paymentMethod,
}: {
  paymentStatus: payment_status;
  paymentMethod: payment_method | null;
}) {
  const isPaid = paymentStatus === "PAID";

  return (
    <Badge
      variant="outline"
      className={
        isPaid
          ? "border-transparent bg-brand-green text-black"
          : "border-transparent bg-brand-orange text-white"
      }
    >
      {formatPayment(paymentStatus, paymentMethod)}
    </Badge>
  );
}
