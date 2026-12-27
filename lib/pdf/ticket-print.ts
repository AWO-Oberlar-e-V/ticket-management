import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import type { TicketPrintData } from "@/lib/actions/ticket-print";

// Texts printed on every ticket. Edit here.
const CONTACT_LINE =
  "Bei Rückfragen: AWO Oberlar - Geschäftsstelle 02241 9451628";
const ORGANISATION_LINES = ["Ortsverein", "Troisdorf-", "Oberlar e. V."];
const SLOGAN = "WIR im Quartier";
const BUS_LIABILITY =
  "Die Teilnahme an der Bustour erfolgt auf eigene Gefahr. Bei etwaigen Schäden während der An- und Abreise und während der Bustour haftet die AWO-Oberlar nicht.";

// One ticket is one A5 landscape page.
const W = 210;
const H = 148;
const FRAME = 6; // Most printers cannot print closer to the edge.
const PAD = 6;
const HEADER = 34;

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

type Logo = { data: string; ratio: number } | null;

/** Logo, vertical line, three lines of text, slogan below. Returns its left edge. */
function drawLogoBlock(doc: jsPDF, logo: Logo, right: number, top: number) {
  const logoHeight = 18;
  const logoWidth = logoHeight * (logo?.ratio ?? 1);
  const gap = 2.5;

  doc.setTextColor(...DARK);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  const textWidth = Math.max(
    ...ORGANISATION_LINES.map((line) => doc.getTextWidth(line)),
  );
  const width = logoWidth + 2 * gap + textWidth;
  const left = right - width;

  if (logo) doc.addImage(logo.data, "PNG", left, top, logoWidth, logoHeight);
  const lineX = left + logoWidth + gap;
  doc.setDrawColor(...DARK);
  doc.setLineWidth(0.4);
  doc.line(lineX, top + 1, lineX, top + logoHeight - 1);
  ORGANISATION_LINES.forEach((line, i) => {
    doc.text(line, lineX + gap, top + 5.2 + i * 5.2);
  });

  // The slogan spans exactly the width of the block above it.
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setFontSize((10 * width) / doc.getTextWidth(SLOGAN));
  doc.text(SLOGAN, left, top + logoHeight + 7);
  return left;
}

/** Name centred on the page; long names use two lines instead of tiny type. */
function drawName(
  doc: jsPDF,
  ticket: TicketPrintData,
  width: number,
  middle: number,
) {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  const name = ticket.customerName;
  const split = name.lastIndexOf(" ");
  const lines =
    doc.getTextWidth(name) <= width || split < 0
      ? [name]
      : [name.slice(0, split), name.slice(split + 1)];
  const size = Math.min(
    ...lines.map((line) => fitFontSize(doc, line, width, 28, 12)),
  );
  doc.setFontSize(size);
  const lineHeight = size * 0.42;
  const first = middle + size * 0.12 - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((line, i) => {
    doc.text(line, W / 2, first + i * lineHeight, { align: "center" });
  });
  if (ticket.isChild) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(12);
    doc.text("(Kind)", W / 2, first + (lines.length - 1) * lineHeight + 6, {
      align: "center",
    });
  }
}

function drawTicket(
  doc: jsPDF,
  ticket: TicketPrintData,
  qr: string,
  logo: Logo,
) {
  const left = FRAME + PAD;
  const right = W - FRAME - PAD;
  const bottom = H - FRAME - PAD;
  const headerBottom = FRAME + HEADER;
  const headerMiddle = FRAME + HEADER / 2;

  // Frame and grey header with the red line, like the paper ticket.
  doc.setFillColor(...GREY);
  doc.rect(FRAME, FRAME, W - 2 * FRAME, HEADER, "F");
  doc.setDrawColor(150, 150, 150);
  doc.setLineWidth(0.3);
  doc.rect(FRAME, FRAME, W - 2 * FRAME, H - 2 * FRAME);
  doc.setDrawColor(...RED);
  doc.setLineWidth(1);
  doc.line(FRAME, headerBottom, W - FRAME, headerBottom);

  // Header: number on the left, name in the middle, logo on the right.
  const logoLeft = drawLogoBlock(doc, logo, right, FRAME + 4);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(38);
  const number = `Nr. ${ticket.ticketNumber}`;
  doc.text(number, left, headerMiddle + 38 * 0.12);
  const numberRight = left + doc.getTextWidth(number);
  const halfWidth = Math.min(W / 2 - numberRight, logoLeft - W / 2) - 4;
  drawName(doc, ticket, 2 * halfWidth, headerMiddle);

  // Trip name, very large; two lines if it is long.
  let y = headerBottom + 19;
  doc.setTextColor(...RED);
  doc.setFont("helvetica", "bold");
  const titleSize = fitFontSize(doc, ticket.eventTitle, right - left, 42, 24);
  const title = (
    doc.splitTextToSize(ticket.eventTitle, right - left) as string[]
  ).slice(0, 2);
  doc.text(title, left, y);
  y += (title.length - 1) * titleSize * 0.41 + 14;

  doc.setTextColor(...DARK);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(16);
  doc.text(
    `${ticket.ticketTypeName}  |  ${formatPrice(ticket.price)}`,
    left,
    y,
  );

  y += 13;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text(formatDate(ticket.eventDate), left, y);
  doc.text(
    `${ticket.bus ? "Abfahrt: " : ""}${ticket.eventTime} Uhr`,
    left,
    y + 8.5,
  );

  const qrSize = 45;
  const qrX = right - qrSize;
  doc.addImage(qr, "PNG", qrX, bottom - qrSize, qrSize, qrSize);

  doc.setFont("helvetica", "normal");
  if (ticket.bus) {
    doc.setFontSize(9);
    const liability = doc.splitTextToSize(
      BUS_LIABILITY,
      qrX - left - 8,
    ) as string[];
    doc.text(liability, left, bottom - 7 - (liability.length - 1) * 3.7);
  }
  doc.setFontSize(10);
  doc.text(CONTACT_LINE, left, bottom);
}

/** Builds the PDF: one A5 landscape page per ticket. */
export async function createTicketPdf(
  tickets: TicketPrintData[],
): Promise<Blob> {
  const logo = await loadLogo();
  const codes = await Promise.all(
    tickets.map((t) =>
      QRCode.toDataURL(t.url, {
        margin: 0,
        errorCorrectionLevel: "M",
        width: 640,
      }),
    ),
  );

  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: [W, H],
    compress: true,
  });
  tickets.forEach((ticket, index) => {
    if (index > 0) doc.addPage([W, H], "landscape");
    drawTicket(doc, ticket, codes[index], logo);
  });

  doc.setProperties({ title: "AWO Oberlar Tickets" });
  // Suggest printing at 100 % instead of shrinking the page.
  doc.viewerPreferences({ PrintScaling: "None" });
  return doc.output("blob");
}
