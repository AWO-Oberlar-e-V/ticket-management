import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import type { TicketPrintData } from "@/lib/actions/ticket-print";

// Texts printed on every ticket. Edit here.
const CONTACT_LINES = [
  "Bei Rückfragen:",
  "AWO Oberlar - Geschäftsstelle 02241 9451628",
];
const ORGANISATION_LINES = ["Ortsverein", "Troisdorf-", "Oberlar e. V."];
const SLOGAN = "WIR im Quartier";
// Printed across every ticket of the test system.
const TEST_NOTE = "TEST - NICHT GÜLTIG";
const BUS_LIABILITY =
  "Die Teilnahme an der Bustour erfolgt auf eigene Gefahr. Bei etwaigen Schäden während der An- und Abreise und während der Bustour haftet die AWO-Oberlar nicht.";

// One ticket is an A5 portrait sheet folded in the middle to A6 landscape.
const W = 148;
const H = 210;
const PANEL = H / 2;
const MARGIN = 9; // Printers cannot print up to the edge.
const LEFT = MARGIN;
const RIGHT = W - MARGIN;

// The only three font sizes on the card.
const LARGE = 28;
const MEDIUM = 16;
const SMALL = 9;

type Color = [number, number, number];
const RED: Color = [226, 0, 26];
const DARK: Color = [30, 30, 30];
const MUTED: Color = [90, 90, 90];
const HAIRLINE: Color = [200, 200, 200];
const BLACK: Color = [0, 0, 0];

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

type TextStyle = {
  size: number;
  bold?: boolean;
  color?: Color;
};

function setStyle(doc: jsPDF, { size, bold, color }: TextStyle) {
  doc.setFont("helvetica", bold ? "bold" : "normal");
  doc.setFontSize(size);
  doc.setTextColor(...(color ?? DARK));
}

/**
 * Prints everything in Arial. jsPDF only knows Helvetica, which has the same
 * character widths, so the font is just renamed in the PDF. Arial is not
 * embedded (its licence does not allow shipping it); Windows and macOS have it.
 */
function applyArial(doc: jsPDF) {
  doc.setFont("helvetica", "normal");
  doc.getFont().postScriptName = "ArialMT";
  doc.setFont("helvetica", "bold");
  doc.getFont().postScriptName = "Arial-BoldMT";
}

const lineHeight = (size: number) => size * 0.42;

/** Wraps at spaces; words that are too wide are split after hyphens. */
function wrap(doc: jsPDF, text: string, width: number): string[] {
  const parts = text
    .trim()
    .split(/\s+/)
    .flatMap((word) => {
      const pieces =
        doc.getTextWidth(word) > width
          ? (word.match(/[^-]*-|[^-]+/g) ?? [word])
          : [word];
      return pieces.map((piece, i) => ({ piece, glue: i === 0 ? " " : "" }));
    });
  const lines: string[] = [];
  for (const { piece, glue } of parts) {
    const last = lines.at(-1);
    if (last !== undefined && doc.getTextWidth(last + glue + piece) <= width) {
      lines[lines.length - 1] = last + glue + piece;
    } else {
      lines.push(piece);
    }
  }
  // A single piece wider than the area has to be broken.
  return lines.flatMap((l) => doc.splitTextToSize(l, width) as string[]);
}

/** Lines centred horizontally at `x` and vertically at `middle`. */
function drawCentered(
  doc: jsPDF,
  lines: string[],
  size: number,
  x: number,
  middle: number,
) {
  const height = lineHeight(size);
  const first = middle + size * 0.126 - ((lines.length - 1) * height) / 2;
  lines.forEach((line, i) => {
    doc.text(line, x, first + i * height, { align: "center" });
  });
}

/** Trip name centred in the area; a very long one drops to the medium size. */
function drawTitle(doc: jsPDF, title: string, top: number, height: number) {
  const width = RIGHT - LEFT;
  let size = LARGE;
  setStyle(doc, { size, bold: true });
  let lines = wrap(doc, title, width);
  const longWord = title
    .split(/[\s-]+/)
    .some((word) => doc.getTextWidth(word) > width);
  if (longWord || lines.length * lineHeight(size) > height) {
    size = MEDIUM;
    setStyle(doc, { size, bold: true });
    lines = wrap(doc, title, width);
  }
  drawCentered(doc, lines, size, W / 2, top + height / 2);
}

function drawRule(doc: jsPDF, y: number, color: Color, thickness: number) {
  doc.setDrawColor(...color);
  doc.setLineWidth(thickness);
  doc.line(LEFT, y, RIGHT, y);
}

/**
 * Logo, vertical line, three lines of text, slogan below. The slogan is small
 * but letter-spaced to span exactly the full width. Returns the left edge.
 */
function drawLogoBlock(doc: jsPDF, logo: Logo, top: number) {
  const gap = 2.2;
  const width = 43;
  const left = RIGHT - width;

  setStyle(doc, { size: SMALL });
  const textWidth = Math.max(
    ...ORGANISATION_LINES.map((line) => doc.getTextWidth(line)),
  );
  const logoWidth = width - 2 * gap - textWidth;
  const logoHeight = logoWidth / (logo?.ratio ?? 1);
  const middle = top + logoHeight / 2;
  if (logo) {
    doc.addImage(logo.data, "PNG", left, top, logoWidth, logoHeight, "logo");
  }
  const lineX = left + logoWidth + gap;
  const step = lineHeight(SMALL) * 1.15;
  doc.setDrawColor(...RED);
  doc.setLineWidth(0.5);
  doc.line(lineX, middle - 1.6 * step, lineX, middle + 1.6 * step);
  ORGANISATION_LINES.forEach((line, i) => {
    doc.text(line, lineX + gap, middle + SMALL * 0.126 + (i - 1) * step);
  });

  setStyle(doc, { size: SMALL, bold: true });
  const charSpace = (width - doc.getTextWidth(SLOGAN)) / (SLOGAN.length - 1);
  doc.text(SLOGAN, left, top + logoHeight + 5, { charSpace });
  return left;
}

/** Front of the folded card: number, name, logo and trip name only. */
function drawFront(doc: jsPDF, ticket: TicketPrintData, logo: Logo) {
  const top = MARGIN;
  const headerHeight = 27;
  const middle = top + headerHeight / 2 - 1;
  const ruleY = top + headerHeight + 2;

  const radius = 10.5;
  const stroke = 0.8;
  doc.setDrawColor(...BLACK);
  doc.setLineWidth(stroke);
  doc.circle(LEFT + radius, middle, radius - stroke / 2, "S");
  setStyle(doc, { size: LARGE, bold: true, color: BLACK });
  // Four digits do not fit into the circle in the large size.
  const number = String(ticket.ticketNumber);
  const numberSize = number.length > 3 ? MEDIUM : LARGE;
  doc.setFontSize(numberSize);
  drawCentered(doc, [number], numberSize, LEFT + radius, middle);

  const logoLeft = drawLogoBlock(doc, logo, top);

  const nameLeft = LEFT + 2 * radius + 3;
  const nameRight = logoLeft - 3;
  const nameX = (nameLeft + nameRight) / 2;
  setStyle(doc, { size: MEDIUM, bold: true });
  const nameLines = wrap(doc, ticket.customerName, nameRight - nameLeft);
  drawCentered(doc, nameLines, MEDIUM, nameX, middle);
  if (ticket.isChild) {
    setStyle(doc, { size: SMALL, color: MUTED });
    doc.text(
      "(Kind)",
      nameX,
      middle + (nameLines.length * lineHeight(MEDIUM)) / 2 + 3.5,
      { align: "center" },
    );
  }

  drawRule(doc, ruleY, RED, 0.8);
  drawTitle(doc, ticket.eventTitle, ruleY + 2, PANEL - MARGIN - ruleY - 6);
  drawRule(doc, PANEL - MARGIN - 1, RED, 0.8);
}

/** Upper inside half: trip name and title photo. */
function drawInsideTop(doc: jsPDF, ticket: TicketPrintData, photo: Photo) {
  if (!photo) {
    drawTitle(doc, ticket.eventTitle, MARGIN, PANEL - 2 * MARGIN);
    return;
  }
  // Two lines in the large size.
  const titleHeight = 2 * lineHeight(LARGE);
  drawTitle(doc, ticket.eventTitle, MARGIN, titleHeight);
  // The whole photo is shown, never cropped.
  const top = MARGIN + titleHeight + 3;
  const maxWidth = RIGHT - LEFT;
  const maxHeight = PANEL - 4 - top;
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

/** Lower inside half: type, price, date, departure, notes and the QR code. */
function drawInsideBottom(doc: jsPDF, ticket: TicketPrintData, qr: string) {
  const bottom = H - MARGIN;
  const qrSize = 38;
  const qrLeft = RIGHT - qrSize;
  const valueLeft = LEFT + 22;

  const rows = [
    ["Ticket", ticket.ticketTypeName],
    ["Preis", formatPrice(ticket.price)],
    ["Datum", formatDate(ticket.eventDate)],
    [
      ticket.bus ? "Abfahrt" : "Beginn",
      `${ticket.eventTime} Uhr, ${ticket.eventLocation}`,
    ],
  ];
  const rowHeight = 10;
  let y = PANEL + 13;
  rows.forEach(([label, value], index) => {
    const isLast = index === rows.length - 1;
    setStyle(doc, { size: SMALL, color: MUTED });
    doc.text(label, LEFT, y);
    setStyle(doc, { size: MEDIUM, bold: true });
    // One line fits above the QR code; more lines must stay left of it. What
    // does not fit is set small instead of being cut off.
    let size = MEDIUM;
    let lines = [value];
    if (doc.getTextWidth(value) > RIGHT - valueLeft) {
      const width = (isLast ? qrLeft - 4 : RIGHT) - valueLeft;
      lines = wrap(doc, value, width);
      if (lines.length > (isLast ? 4 : 1)) {
        size = SMALL;
        setStyle(doc, { size, bold: true });
        lines = wrap(doc, value, width);
      }
    }
    lines.forEach((line, i) => {
      doc.text(line, valueLeft, y + i * lineHeight(size));
    });
    if (!isLast) drawRule(doc, y + 3.2, HAIRLINE, 0.2);
    y += rowHeight;
  });

  // Notes at the bottom, left of the QR code.
  setStyle(doc, { size: SMALL, color: MUTED });
  const notes = [...CONTACT_LINES];
  if (ticket.bus) {
    notes.push("", ...wrap(doc, BUS_LIABILITY, qrLeft - 6 - LEFT));
  }
  const step = lineHeight(SMALL) * 1.15;
  notes.forEach((line, i) => {
    doc.text(line, LEFT, bottom - (notes.length - 1 - i) * step);
  });

  const codeHeight = 4.5;
  doc.addImage(qr, "PNG", qrLeft, bottom - codeHeight - qrSize, qrSize, qrSize);
  setStyle(doc, { size: SMALL });
  doc.text(ticket.code, qrLeft + qrSize / 2, bottom, { align: "center" });
}

/**
 * Note of the test system, from the bottom left to the top right of the area
 * (upper left corner at 0/0). See-through, and clear of the QR code.
 */
function drawTestNote(doc: jsPDF, height: number) {
  const diagonal = Math.hypot(W, height);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  const size = (10 * diagonal * 0.78) / doc.getTextWidth(TEST_NOTE);
  doc.setFontSize(size);
  const textWidth = doc.getTextWidth(TEST_NOTE);
  const cos = W / diagonal;
  const sin = height / diagonal;
  // Half the height of the capitals, so that the note is centred.
  const drop = size * 0.126;

  doc.saveGraphicsState();
  doc.setGState(doc.GState({ opacity: 0.35 }));
  doc.setTextColor(...RED);
  doc.text(
    TEST_NOTE,
    W / 2 - (textWidth / 2) * cos + drop * sin,
    height / 2 + (textWidth / 2) * sin + drop * cos,
    { angle: (Math.atan2(height, W) * 180) / Math.PI },
  );
  doc.restoreGraphicsState();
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
 * because folding turns it over; the back stays empty. Page 2 is the inside.
 */
export async function createTicketPdf(
  tickets: TicketPrintData[],
  isTest: boolean,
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
  applyArial(doc);
  tickets.forEach((ticket, index) => {
    if (index > 0) doc.addPage([W, H], "portrait");
    upsideDown(doc, () => {
      drawFront(doc, ticket, logo);
      if (isTest) drawTestNote(doc, PANEL);
    });
    doc.addPage([W, H], "portrait");
    drawInsideTop(doc, ticket, photos.get(ticket.eventId) ?? null);
    drawInsideBottom(doc, ticket, codes[index]);
    if (isTest) drawTestNote(doc, H);
  });

  doc.setProperties({ title: "AWO Oberlar Tickets" });
  // Suggest printing at 100 % and on both sides.
  doc.viewerPreferences({ PrintScaling: "None", Duplex: "DuplexFlipLongEdge" });
  return doc.output("blob");
}
