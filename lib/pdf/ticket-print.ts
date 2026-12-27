import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import type { TicketPrintData } from "@/lib/actions/ticket-print";

// Texts printed on every ticket. Edit here.
const CONTACT_LINE =
  "Bei Rückfragen: AWO Oberlar - Geschäftsstelle 02241 9451628";
const ORGANISATION_LINES = [
  "Ortsverein Troisdorf-Oberlar e.V.",
  "WIR im Quartier",
];
const BUS_LIABILITY =
  "Die Teilnahme an der Bustour erfolgt auf eigene Gefahr. Bei etwaigen Schäden während der An- und Abreise und während der Bustour haftet die AWO-Oberlar nicht.";
const QR_CAPTION = "Echtheit prüfen";

export type TicketLayout = "a6" | "a4";

// One ticket is A6 landscape.
const W = 148;
const H = 105;
const FRAME = 5; // Most printers cannot print closer to the edge.
const PAD = 3;

const RED: [number, number, number] = [226, 0, 26];
const GREY: [number, number, number] = [225, 225, 225];
const DARK: [number, number, number] = [30, 30, 30];

function formatPrice(price: number): string {
  return `${price.toFixed(2).replace(".", ",")} €`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("de-DE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/** The AWO logo is an SVG; jsPDF needs a raster image. */
async function loadLogo(): Promise<{ data: string; ratio: number } | null> {
  try {
    const image = new Image();
    image.src = "/logo.svg";
    await image.decode();
    const width = 700;
    const height = Math.round(width * (1200 / 1400));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.drawImage(image, 0, 0, width, height);
    return { data: canvas.toDataURL("image/png"), ratio: 1400 / 1200 };
  } catch {
    return null;
  }
}

/** Largest font size (down to `min`) at which `text` fits into `width` mm. */
function fitFontSize(
  doc: jsPDF,
  text: string,
  width: number,
  max: number,
  min: number,
): number {
  let size = max;
  doc.setFontSize(size);
  while (size > min && doc.getTextWidth(text) > width) {
    size -= 0.5;
    doc.setFontSize(size);
  }
  return size;
}

function drawTicket(
  doc: jsPDF,
  ticket: TicketPrintData,
  qr: string,
  logo: { data: string; ratio: number } | null,
  ox: number,
  oy: number,
) {
  const left = ox + FRAME + PAD;
  const right = ox + W - FRAME - PAD;
  const innerWidth = right - left;

  // Frame and grey header with the red line, like the paper ticket.
  doc.setDrawColor(150, 150, 150);
  doc.setLineWidth(0.3);
  doc.rect(ox + FRAME, oy + FRAME, W - 2 * FRAME, H - 2 * FRAME);
  doc.setFillColor(...GREY);
  doc.rect(ox + FRAME, oy + FRAME, W - 2 * FRAME, 19, "F");
  doc.setDrawColor(...RED);
  doc.setLineWidth(0.8);
  doc.line(ox + FRAME, oy + FRAME + 19, ox + W - FRAME, oy + FRAME + 19);

  if (logo) {
    const logoHeight = 13;
    doc.addImage(
      logo.data,
      "PNG",
      left,
      oy + FRAME + 3,
      logoHeight * logo.ratio,
      logoHeight,
    );
  }
  const textLeft = left + 13 * (logo?.ratio ?? 1) + 2;
  doc.setTextColor(...DARK);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("AWO Oberlar", textLeft, oy + FRAME + 9);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  ORGANISATION_LINES.forEach((line, i) => {
    doc.text(line, textLeft, oy + FRAME + 12.5 + i * 3);
  });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(30);
  doc.text(`Nr. ${ticket.ticketNumber}`, right, oy + FRAME + 15.5, {
    align: "right",
  });

  // Trip name, very large.
  let y = oy + FRAME + 19 + 10;
  doc.setTextColor(...RED);
  doc.setFont("helvetica", "bold");
  fitFontSize(doc, ticket.eventTitle, innerWidth, 26, 13);
  doc.text(ticket.eventTitle, left, y);

  // Name, also large.
  y += 11;
  doc.setTextColor(...DARK);
  const name = ticket.isChild
    ? `${ticket.customerName} (Kind)`
    : ticket.customerName;
  fitFontSize(doc, name, innerWidth, 20, 11);
  doc.text(name, left, y);

  y += 7;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text(
    `${ticket.ticketTypeName}  |  ${formatPrice(ticket.price)}`,
    left,
    y,
  );

  // Date, time and place, left of the QR code.
  const qrSize = 30;
  const qrX = right - qrSize;
  const qrY = oy + H - FRAME - PAD - qrSize - 4;
  const textWidth = qrX - left - 4;

  y += 8;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  const when = ticket.bus
    ? `${formatDate(ticket.eventDate)} - Abfahrt: ${ticket.eventTime} Uhr`
    : `${formatDate(ticket.eventDate)} - ${ticket.eventTime} Uhr`;
  const whenLines = doc.splitTextToSize(when, textWidth) as string[];
  doc.text(whenLines, left, y);
  y += whenLines.length * 4.6;
  if (ticket.eventLocation) {
    doc.setFont("helvetica", "normal");
    const placeLines = doc.splitTextToSize(
      ticket.eventLocation,
      textWidth,
    ) as string[];
    doc.text(placeLines.slice(0, 2), left, y);
    y += Math.min(placeLines.length, 2) * 4.6;
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  const description = (
    doc.splitTextToSize(ticket.eventDescription, textWidth) as string[]
  ).slice(0, 2);
  doc.text(description, left, y + 1);
  y += description.length * 3.2 + 2;

  if (ticket.bus) {
    doc.setFontSize(6);
    const liability = doc.splitTextToSize(BUS_LIABILITY, textWidth) as string[];
    doc.text(liability, left, y + 1);
  }

  doc.setFontSize(7);
  doc.text(CONTACT_LINE, left, oy + H - FRAME - PAD);

  // QR code with a little air around it so scanners find it reliably.
  doc.setFillColor(255, 255, 255);
  doc.rect(qrX - 1, qrY - 1, qrSize + 2, qrSize + 2, "F");
  doc.addImage(qr, "PNG", qrX, qrY, qrSize, qrSize);
  doc.setFontSize(6);
  doc.setTextColor(110, 110, 110);
  doc.text(QR_CAPTION, qrX + qrSize / 2, qrY + qrSize + 3, { align: "center" });
}

/**
 * Builds the PDF. "a6": one ticket per A6 landscape page, to be printed at
 * 100 %. "a4": four tickets per A4 landscape page with cut marks.
 */
export async function createTicketPdf(
  tickets: TicketPrintData[],
  layout: TicketLayout,
): Promise<Blob> {
  const logo = await loadLogo();
  const codes = await Promise.all(
    tickets.map((t) =>
      QRCode.toDataURL(t.url, {
        margin: 0,
        errorCorrectionLevel: "M",
        width: 480,
      }),
    ),
  );

  const doc =
    layout === "a6"
      ? new jsPDF({
          orientation: "landscape",
          unit: "mm",
          format: [W, H],
          compress: true,
        })
      : new jsPDF({
          orientation: "landscape",
          unit: "mm",
          format: "a4",
          compress: true,
        });

  tickets.forEach((ticket, index) => {
    if (layout === "a6") {
      if (index > 0) doc.addPage([W, H], "landscape");
      drawTicket(doc, ticket, codes[index], logo, 0, 0);
      return;
    }
    const slot = index % 4;
    if (index > 0 && slot === 0) doc.addPage("a4", "landscape");
    const ox = (slot % 2) * 148.5;
    const oy = Math.floor(slot / 2) * 105;
    if (slot === 0) {
      doc.setDrawColor(170, 170, 170);
      doc.setLineWidth(0.2);
      doc.setLineDashPattern([2, 2], 0);
      doc.line(148.5, 0, 148.5, 210);
      doc.line(0, 105, 297, 105);
      doc.setLineDashPattern([], 0);
    }
    drawTicket(doc, ticket, codes[index], logo, ox, oy);
  });

  doc.setProperties({ title: "AWO Oberlar Tickets" });
  return doc.output("blob");
}
