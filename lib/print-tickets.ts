import { toast } from "sonner";
import { getTicketPrintData } from "@/lib/actions/ticket-print";

/** Opens the folding cards (two A5 pages per ticket) as PDF in a new tab. */
export async function printTickets(ticketIds: string[]) {
  // Open the tab right away: browsers block pop-ups opened after an await.
  const tab = window.open("", "_blank");
  try {
    const data = await getTicketPrintData(ticketIds);
    if (!data.success) {
      tab?.close();
      toast.error(data.error);
      return;
    }
    const { createTicketPdf } = await import("@/lib/pdf/ticket-print");
    const url = URL.createObjectURL(
      await createTicketPdf(data.tickets, data.isTest),
    );
    if (tab) tab.location.href = url;
    else window.location.href = url;
  } catch (error) {
    console.error(error);
    tab?.close();
    toast.error("Das PDF konnte nicht erstellt werden");
  }
}
