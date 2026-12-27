import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type {
  mobility_aid,
  payment_method,
  payment_status,
} from "@/lib/generated/prisma";
import { formatPayment, PAYMENT_METHOD_LABELS } from "@/lib/utils";

/** Mobilitätshilfe as shown in the export. */
const MOBILITY_AID_LABELS: Record<mobility_aid, string> = {
  NONE: "-",
  WHEELCHAIR: "Rollstuhl",
  WALKER: "Rollator",
  OTHER: "Andere",
};

type TicketType = {
  id: string;
  name: string;
  price: number;
  eventId: string;
  order: number;
};

type Ticket = {
  ticketNumber: number | null;
  id: string;
  quantity: number;
  totalPrice: number;
  status: string;
  paymentStatus: payment_status;
  paymentMethod: payment_method | null;
  purchaseDate: Date;
  customer: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string;
    isMember: boolean;
    mobilityAid: string;
    emergencyContact: string;
    parentId?: string | null;
  };
  ticketType: {
    id: string;
    name: string;
    price: number;
    category?: string;
  };
};

type RefundedTicket = {
  ticketNumber: number | null;
  id: string;
  totalPrice: number;
  status: string;
  paymentMethod: payment_method | null;
  refundDate: Date;
  customer: {
    id: string;
    firstName: string;
    lastName: string;
    isMember: boolean;
  };
  ticketType: {
    id: string;
    name: string;
    price: number;
  };
};

type WaitingListEntry = {
  id: string;
  status: string;
  notifiedAt: Date | null;
  createdAt: Date;
  customer: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string;
    isMember: boolean;
  };
  waitingListTicketTypes: Array<{
    id: string;
    requestedTickets: number;
    ticketType: {
      id: string;
      name: string;
      price: number;
    };
  }>;
};

type EventData = {
  id: string;
  title: string;
  description: string;
  date: Date;
  time: string;
  location: string;
  maxTickets: number;
  bus: boolean;
  soldTicketsCount: number;
  remainingCapacity: number;
  ticketTypes: TicketType[];
  tickets: Ticket[];
  waitingLists: WaitingListEntry[];
  refundedTickets: RefundedTicket[];
};

export type ExportSections = {
  eventDetails: boolean;
  ticketTypes: boolean;
  soldTickets: boolean;
  waitingList: boolean;
  refunds: boolean;
};

function formatDate(date: Date): string {
  return new Date(date).toLocaleDateString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function formatDateTime(date: Date): string {
  return new Date(date).toLocaleString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatPrice(price: number): string {
  return `${price.toFixed(2)} €`;
}

function getStatusLabel(status: string): string {
  switch (status) {
    case "active":
      return "Aktiv";
    case "rückgabe":
      return "Rückgabe";
    case "refunded":
      return "Erstattet";
    case "waiting":
      return "Wartend";
    case "notified":
    case "benachrichtigt":
      return "Benachrichtigt";
    case "pending":
      return "Ausstehend";
    case "completed":
      return "Abgeschlossen";
    default:
      return status;
  }
}

export function exportEventToPDF(
  event: EventData,
  sections: ExportSections,
): void {
  const doc = new jsPDF();
  let yPosition = 20;

  // Title
  doc.setFontSize(20);
  doc.setFont("helvetica", "bold");
  doc.text(event.title, 14, yPosition);
  yPosition += 10;

  // Bus badge if applicable
  if (event.bus) {
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.setDrawColor(100);
    doc.setFillColor(240, 240, 240);
    doc.roundedRect(14, yPosition - 4, 20, 6, 1, 1, "FD");
    doc.text("Busfahrt", 16, yPosition);
    yPosition += 10;
  }

  // Event Details Section
  if (sections.eventDetails) {
    yPosition += 5;
    doc.setFontSize(12);
    doc.setFont("helvetica", "normal");

    if (event.description) {
      const descriptionLines = doc.splitTextToSize(event.description, 180);
      doc.setTextColor(100);
      doc.text(descriptionLines, 14, yPosition);
      yPosition += descriptionLines.length * 5 + 5;
    }

    doc.setTextColor(0);
    doc.text(`${event.bus ? "Abfahrtsort" : "Ort"}: ${event.location}`, 14, yPosition);
    yPosition += 7;
    doc.text(`Datum: ${formatDate(event.date)}`, 14, yPosition);
    yPosition += 7;
    doc.text(`Uhrzeit: ${event.time}`, 14, yPosition);
    yPosition += 7;
    doc.text(
      `Kapazität: ${event.soldTicketsCount} / ${event.maxTickets} Tickets verkauft (${event.remainingCapacity} verfügbar)`,
      14,
      yPosition,
    );
    yPosition += 15;
  }

  // Ticket Types Section
  if (sections.ticketTypes && event.ticketTypes.length > 0) {
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("Tickettypen", 14, yPosition);
    yPosition += 5;

    const ticketTypeData = event.ticketTypes.map((type) => [
      type.name,
      formatPrice(type.price),
    ]);

    autoTable(doc, {
      startY: yPosition,
      head: [["Name", "Preis"]],
      body: ticketTypeData,
      theme: "striped",
      headStyles: { fillColor: [60, 60, 60] },
      margin: { left: 14, right: 14 },
    });

    yPosition =
      (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable
        .finalY + 15;
  }

  // Sold Tickets Section
  if (sections.soldTickets && event.tickets.length > 0) {
    // Check if we need a new page
    if (yPosition > 230) {
      doc.addPage();
      yPosition = 20;
    }

    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("Verkaufte Tickets", 14, yPosition);
    yPosition += 5;

    // Sort tickets by purchase date to get ticket numbers
    // Secondary sort by ID ensures stable ordering for tickets with same purchaseDate (batch purchases)
    const sortedTickets = [...event.tickets].sort(
      (a, b) => (a.ticketNumber ?? 0) - (b.ticketNumber ?? 0),
    );

    // One table per ticket type; the type is the heading, so no column for it.
    // Ticket numbers stay in purchase order across all groups.
    const showQuantity = !event.bus;
    const numbered = sortedTickets.map((ticket) => ({
      ticket,
      number: ticket.ticketNumber ?? 0,
    }));

    const groups = new Map<string, { name: string; items: typeof numbered }>();
    for (const item of numbered) {
      const key = item.ticket.ticketType.id;
      if (!groups.has(key)) {
        groups.set(key, { name: item.ticket.ticketType.name, items: [] });
      }
      groups.get(key)?.items.push(item);
    }

    for (const group of groups.values()) {
      const ticketCount = group.items.reduce(
        (sum, item) => sum + item.ticket.quantity,
        0,
      );
      if (yPosition > 230) {
        doc.addPage();
        yPosition = 20;
      }
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.text(`${group.name} (${ticketCount} Tickets)`, 14, yPosition);
      yPosition += 4;

      // Child tickets carry no mobility aid.
      const showMobility = group.items.some(({ ticket }) => ticket.ticketType.category !== "child");

      const head = [
        "Nr.",
        "Kunde",
        ...(showQuantity ? ["Anzahl"] : []),
        "Handynummer",
        "Notfallkontakt",
        ...(showMobility ? ["Mobilitätshilfe"] : []),
        "Status",
        "Zahlung",
      ];
      const body = group.items.map(({ ticket, number }) => [
        `#${number}`,
        `${ticket.customer.firstName} ${ticket.customer.lastName}`,
        ...(showQuantity ? [`${ticket.quantity}x`] : []),
        ticket.customer.phone,
        ticket.customer.emergencyContact?.trim() || "-",
        ...(showMobility
          ? [
              ticket.customer.parentId
                ? "-"
                : (MOBILITY_AID_LABELS[ticket.customer.mobilityAid as mobility_aid] ?? "-"),
            ]
          : []),
        ticket.status === "rückgabe" ? "Rückgabe" : "Aktiv",
        formatPayment(ticket.paymentStatus, ticket.paymentMethod),
      ]);

      // Columns size to their content and text is never wrapped; a value too long
      // for its column is shortened with "…" instead of breaking the line.
      const columnStyles = Object.fromEntries(head.map((_, i) => [i, { cellWidth: "auto" as const }]));

      autoTable(doc, {
        startY: yPosition,
        head: [head],
        body,
        theme: "striped",
        headStyles: { fillColor: [60, 60, 60] },
        margin: { left: 14, right: 14 },
        styles: { fontSize: 9, overflow: "ellipsize", cellPadding: 1.5 },
        columnStyles,
      });

      yPosition =
        (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable
          .finalY + 10;
    }
    yPosition =
      (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable
        .finalY + 15;
  }

  // Waiting List Section
  if (sections.waitingList && event.waitingLists.length > 0) {
    // Check if we need a new page
    if (yPosition > 230) {
      doc.addPage();
      yPosition = 20;
    }

    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("Warteliste", 14, yPosition);
    yPosition += 5;

    // Sort by createdAt to get positions
    const sortedEntries = [...event.waitingLists].sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );

    const waitingListData = sortedEntries.map((entry, index) => {
      const ticketInfo = entry.waitingListTicketTypes
        .map((wlt) => `${wlt.requestedTickets}x ${wlt.ticketType.name}`)
        .join(", ");

      return [
        `${index + 1}`,
        `${entry.customer.firstName} ${entry.customer.lastName}`,
        ticketInfo,
        formatDate(entry.createdAt),
        getStatusLabel(entry.status),
      ];
    });

    autoTable(doc, {
      startY: yPosition,
      head: [["Pos.", "Kunde", "Gewünschte Tickets", "Hinzugefügt", "Status"]],
      body: waitingListData,
      theme: "striped",
      headStyles: { fillColor: [60, 60, 60] },
      margin: { left: 14, right: 14 },
      styles: { fontSize: 9 },
    });

    yPosition =
      (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable
        .finalY + 15;
  }

  // Refunds Section
  if (sections.refunds && event.refundedTickets.length > 0) {
    // Check if we need a new page
    if (yPosition > 230) {
      doc.addPage();
      yPosition = 20;
    }

    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("Rückerstattungen", 14, yPosition);
    yPosition += 5;

    // Sort by refund date to get numbers, matching the table in the web app
    const sortedRefunds = [...event.refundedTickets].sort((a, b) => {
      const dateDiff =
        new Date(a.refundDate).getTime() - new Date(b.refundDate).getTime();
      if (dateDiff !== 0) return dateDiff;
      return a.id.localeCompare(b.id);
    });

    const refundData = sortedRefunds.map((refund) => [
      refund.ticketNumber ? `#${refund.ticketNumber}` : "-",
      `${refund.customer.firstName} ${refund.customer.lastName}`,
      refund.ticketType.name,
      formatPrice(refund.totalPrice),
      refund.paymentMethod ? PAYMENT_METHOD_LABELS[refund.paymentMethod] : "—",
      getStatusLabel(refund.status),
    ]);

    autoTable(doc, {
      startY: yPosition,
      head: [["Nr.", "Kunde", "Tickettyp", "Betrag", "Zahlungsart", "Status"]],
      body: refundData,
      theme: "striped",
      headStyles: { fillColor: [60, 60, 60] },
      margin: { left: 14, right: 14 },
      styles: { fontSize: 9 },
    });

    yPosition =
      (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable
        .finalY + 15;
  }

  // Footer with export timestamp
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(128);
    doc.text(
      `Exportiert am: ${formatDateTime(new Date())}`,
      14,
      doc.internal.pageSize.height - 10,
    );
    doc.text(
      `Seite ${i} von ${pageCount}`,
      doc.internal.pageSize.width - 30,
      doc.internal.pageSize.height - 10,
    );
  }

  // Generate filename
  const sanitizedTitle = event.title
    .replace(/[^a-zA-Z0-9äöüÄÖÜß\s-]/g, "")
    .replace(/\s+/g, "-");
  const dateStr = formatDate(event.date).replace(/\./g, "-");
  const filename = `${sanitizedTitle}_${dateStr}.pdf`;

  // Save the PDF
  doc.save(filename);
}
