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

// One ticket is an A5 portrait sheet folded in the middle to A6 landscape.
const W = 148;
const H = 210;
const PANEL = H / 2;
const FRAME = 6; // Most printers cannot print closer to the edge.
const PAD = 5;
const HEADER = 26;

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
type Photo = { data: string; width: number; height: number } | null;

async function loadPhoto(eventId: string): Promise<Photo> {
  const response = await fetch(`/api/event-image/${eventId}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Titelfoto nicht ladbar");
  const blob = await response.blob();
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
  const bitmap = await createImageBitmap(blob);
  return { data, width: bitmap.width, height: bitmap.height };
}

/** Logo, vertical line, three lines of text, slogan below. Returns its left edge. */
function drawLogoBlock(doc: jsPDF, logo: Logo, right: number, top: number) {
  const logoHeight = 14;
  const logoWidth = logoHeight * (logo?.ratio ?? 1);
  const gap = 2;

  doc.setTextColor(...DARK);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  const textWidth = Math.max(
    ...ORGANISATION_LINES.map((line) => doc.getTextWidth(line)),
  );
  const width = logoWidth + 2 * gap + textWidth;
  const left = right - width;

  if (logo) {
    doc.addImage(logo.data, "PNG", left, top, logoWidth, logoHeight, "logo");
  }
  const lineX = left + logoWidth + gap;
  doc.setDrawColor(...DARK);
  doc.setLineWidth(0.4);
  doc.line(lineX, top + 0.8, lineX, top + logoHeight - 0.8);
  ORGANISATION_LINES.forEach((line, i) => {
    doc.text(line, lineX + gap, top + 4 + i * 4.1);
  });

  // The slogan spans exactly the width of the block above it.
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setFontSize((10 * width) / doc.getTextWidth(SLOGAN));
  doc.text(SLOGAN, left, top + logoHeight + 5.5);
  return left;
}

/** Name centred at `x`; long names use two lines instead of tiny type. */
function drawName(
  doc: jsPDF,
  ticket: TicketPrintData,
  x: number,
  width: number,
  middle: number,
) {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  const name = ticket.customerName;
  const split = name.lastIndexOf(" ");
  const lines =
    doc.getTextWidth(name) <= width || split < 0
      ? [name]
      : [name.slice(0, split), name.slice(split + 1)];
  const size = Math.min(
    ...lines.map((line) => fitFontSize(doc, line, width, 22, 9)),
  );
  doc.setFontSize(size);
  const lineHeight = size * 0.42;
  const first = middle + size * 0.12 - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((line, i) => {
    doc.text(line, x, first + i * lineHeight, { align: "center" });
  });
  if (ticket.isChild) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text("(Kind)", x, first + (lines.length - 1) * lineHeight + 5, {
      align: "center",
    });
  }
}

/** Trip name centred in the given area, as large as it fits (up to three lines). */
function drawTitle(
  doc: jsPDF,
  title: string,
  top: number,
  height: number,
  max: number,
) {
  const width = W - 2 * (FRAME + PAD);
  doc.setTextColor(...RED);
  doc.setFont("helvetica", "bold");
  // Never break inside a word: the longest one limits the size.
  let size = Math.min(
    ...title.split(/\s+/).map((word) => fitFontSize(doc, word, width, max, 12)),
  );
  let lines: string[] = [];
  for (; size >= 12; size -= 1) {
    doc.setFontSize(size);
    lines = doc.splitTextToSize(title, width) as string[];
    if (lines.length <= 3 && lines.length * size * 0.41 <= height) break;
  }
  doc.setFontSize(size);
  const lineHeight = size * 0.41;
  const first =
    top + height / 2 + size * 0.12 - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((line, i) => {
    doc.text(line, W / 2, first + i * lineHeight, { align: "center" });
  });
}

/** Front of the folded card: number, name, logo and trip name only. */
function drawFront(doc: jsPDF, ticket: TicketPrintData, logo: Logo) {
  const left = FRAME + PAD;
  const right = W - FRAME - PAD;
  const headerBottom = FRAME + HEADER;
  const headerMiddle = FRAME + HEADER / 2;

  doc.setFillColor(...GREY);
  doc.rect(FRAME, FRAME, W - 2 * FRAME, HEADER, "F");
  doc.setDrawColor(150, 150, 150);
  doc.setLineWidth(0.3);
  doc.rect(FRAME, FRAME, W - 2 * FRAME, PANEL - 2 * FRAME);
  doc.setDrawColor(...RED);
  doc.setLineWidth(1);
  doc.line(FRAME, headerBottom, W - FRAME, headerBottom);

  const logoLeft = drawLogoBlock(doc, logo, right, FRAME + 3);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(27);
  const number = `Nr. ${ticket.ticketNumber}`;
  doc.text(number, left, headerMiddle + 27 * 0.12);
  const nameLeft = left + doc.getTextWidth(number) + 3;
  const nameRight = logoLeft - 3;
  drawName(
    doc,
    ticket,
    (nameLeft + nameRight) / 2,
    nameRight - nameLeft,
    headerMiddle,
  );

  drawTitle(
    doc,
    ticket.eventTitle,
    headerBottom + 4,
    PANEL - FRAME - headerBottom - 8,
    46,
  );
}

/** Back of the folded card: contact and, for bus trips, the liability note. */
function drawBack(doc: jsPDF, ticket: TicketPrintData) {
  const left = FRAME + PAD;
  doc.setTextColor(...DARK);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const lines = ticket.bus
    ? (doc.splitTextToSize(BUS_LIABILITY, W - 2 * left) as string[])
    : [];
  lines.push(...(lines.length > 0 ? [""] : []), CONTACT_LINE);
  lines.forEach((line, i) => {
    doc.text(line, left, H - FRAME - PAD - (lines.length - 1 - i) * 3.9);
  });
}

/** Upper inside half: trip name and title photo. */
function drawInsideTop(doc: jsPDF, ticket: TicketPrintData, photo: Photo) {
  if (!photo) {
    drawTitle(doc, ticket.eventTitle, FRAME, PANEL - 2 * FRAME, 46);
    return;
  }
  drawTitle(doc, ticket.eventTitle, FRAME, 20, 30);
  // The whole photo is shown, never cropped.
  const top = FRAME + 22;
  const maxWidth = W - 2 * (FRAME + PAD);
  const maxHeight = PANEL - 5 - top;
  const scale = Math.min(maxWidth / photo.width, maxHeight / photo.height);
  const width = photo.width * scale;
  const height = photo.height * scale;
  doc.addImage(
    photo.data,
    "JPEG",
    (W - width) / 2,
    top + (maxHeight - height) / 2,
    width,
    height,
    `photo-${ticket.eventId}`,
  );
}

/** Lower inside half: type, price, date, departure and the QR code. */
function drawInsideBottom(doc: jsPDF, ticket: TicketPrintData, qr: string) {
  const left = FRAME + PAD;
  const right = W - FRAME - PAD;
  const bottom = H - FRAME - PAD;
  const qrSize = 36;
  const qrLeft = right - qrSize;

  doc.setTextColor(...DARK);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(16);
  let y = PANEL + 16;
  doc.text(
    doc.splitTextToSize(ticket.ticketTypeName, right - left)[0],
    left,
    y,
  );
  y += 8;
  doc.text(formatPrice(ticket.price), left, y);

  y += 14;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(formatDate(ticket.eventDate), left, y);
  y += 8;
  const departure = `${ticket.bus ? "Abfahrt: " : ""}${ticket.eventTime} Uhr, ${ticket.eventLocation}`;
  // One line fits above the QR code; more lines must stay left of it.
  const fitsOneLine = doc.getTextWidth(departure) <= right - left;
  const lines = fitsOneLine
    ? [departure]
    : (doc.splitTextToSize(departure, qrLeft - left - 5) as string[]);
  lines.slice(0, 4).forEach((line, i) => {
    doc.text(line, left, y + i * 7);
  });

  doc.addImage(qr, "PNG", qrLeft, bottom - 4.5 - qrSize, qrSize, qrSize);
  doc.setFont("courier", "bold");
  doc.setFontSize(10);
  doc.setFontSize((10 * qrSize) / doc.getTextWidth(ticket.code));
  doc.text(ticket.code, qrLeft, bottom);
}

/** Runs `draw` with the upper half of the page turned upside down. */
function upsideDown(doc: jsPDF, draw: () => void) {
  const k = 72 / 25.4;
  doc.saveGraphicsState();
  doc.setCurrentTransformationMatrix(
    // PDF coordinates start at the bottom left, in points.
    doc.Matrix(-1, 0, 0, -1, W * k, 2 * (H - PANEL / 2) * k),
  );
  draw();
  doc.restoreGraphicsState();
}

/**
 * Builds the PDF: two A5 portrait pages per ticket, for printing on both
 * sides (flip on the long edge) and folding in the middle, fold on top.
 * Page 1 is the outside: the front is the upper half and stands upside down,
 * because folding turns it over. Page 2 is the inside.
 */
export async function createTicketPdf(
  tickets: TicketPrintData[],
): Promise<Blob> {
  const eventIds = [
    ...new Set(tickets.filter((t) => t.hasImage).map((t) => t.eventId)),
  ];
  const [logo, codes, photoList] = await Promise.all([
    loadLogo(),
    Promise.all(
      tickets.map((t) =>
        QRCode.toDataURL(t.url, {
          margin: 0,
          errorCorrectionLevel: "M",
          width: 640,
        }),
      ),
    ),
    Promise.all(eventIds.map(loadPhoto)),
  ]);
  const photos = new Map(eventIds.map((id, i) => [id, photoList[i]]));

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: [W, H],
    compress: true,
  });
  tickets.forEach((ticket, index) => {
    if (index > 0) doc.addPage([W, H], "portrait");
    upsideDown(doc, () => drawFront(doc, ticket, logo));
    drawBack(doc, ticket);
    doc.addPage([W, H], "portrait");
    drawInsideTop(doc, ticket, photos.get(ticket.eventId) ?? null);
    drawInsideBottom(doc, ticket, codes[index]);
  });

  doc.setProperties({ title: "AWO Oberlar Tickets" });
  // Suggest printing at 100 % and on both sides.
  doc.viewerPreferences({ PrintScaling: "None", Duplex: "DuplexFlipLongEdge" });
  return doc.output("blob");
}
