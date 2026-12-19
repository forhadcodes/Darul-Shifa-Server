/**
 * Dependency-free PDF generator for Darul Shifa documents.
 *
 * Produces valid PDF 1.4 documents (A4) using the built-in Helvetica fonts, so
 * receipts and prescriptions download instantly without a heavy PDF library:
 *  - payment invoices / receipts (`downloadInvoicePdf`)
 *  - prescriptions + consultation notes (`downloadPrescriptionPdf`, multi-page)
 *
 * All content is kept ASCII-safe; BDT amounts are written as `BDT 1,200.00`.
 */

import type { Mode } from '@darul-shifa/shared';
import type { PaymentReceipt } from '@/types/payment';
import { formatSlotDate } from '@/lib/format';

const PAGE_WIDTH = 595;
const PAGE_HEIGHT = 842;
const MARGIN = 48;
/** Lowest y a body line may sit at before flowing onto the next page. */
const BODY_BOTTOM = 116;
const LINE_HEIGHT = 14;

type Rgb = readonly [number, number, number];

const MAROON: Rgb = [0.545, 0.102, 0.102];
const CORAL: Rgb = [0.91, 0.416, 0.361];
const INK: Rgb = [0.165, 0.102, 0.102];
const MUTED: Rgb = [0.478, 0.361, 0.345];
const LINE: Rgb = [0.898, 0.863, 0.847];
const SOFT: Rgb = [0.996, 0.973, 0.965];
const WHITE: Rgb = [1, 1, 1];

type FontKey = 'F1' | 'F2';

interface TextOptions {
  text: string;
  x: number;
  y: number;
  size: number;
  font?: FontKey;
  color?: Rgb;
}

function normalizeAscii(value: string): string {
  return value
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u20B9|\u09F3/g, 'BDT ')
    .replace(/[^\x20-\x7E]/g, '?');
}

function escapePdfText(value: string): string {
  return normalizeAscii(value).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function colorOp(rgb: Rgb, stroke = false): string {
  return `${rgb.map((channel) => channel.toFixed(3)).join(' ')} ${stroke ? 'RG' : 'rg'}`;
}

function textCommands(options: TextOptions): string {
  const { text, x, y, size, font = 'F1', color = INK } = options;
  return [
    'BT',
    `/${font} ${size} Tf`,
    colorOp(color),
    `${x} ${y} Td`,
    `(${escapePdfText(text)}) Tj`,
    'ET',
  ].join('\n');
}

function ruleCommands(y: number, color: Rgb = LINE, width = 0.75): string {
  return [
    colorOp(color, true),
    `${width} w`,
    `${MARGIN} ${y} m`,
    `${PAGE_WIDTH - MARGIN} ${y} l`,
    'S',
  ].join('\n');
}

function formatBdtAmount(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `BDT ${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return 'Pending confirmation';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Pending confirmation';
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

function truncate(value: string, maxChars: number): string {
  if (value.length <= maxChars) return value;
  return `${value.slice(0, Math.max(0, maxChars - 3)).trimEnd()}...`;
}

/** Greedy word-wrap for a single paragraph using the approximated Helvetica width. */
function wrapLine(line: string, maxChars: number): string[] {
  const trimmed = line.replace(/\s+$/, '');
  if (trimmed.length <= maxChars) return [trimmed];

  const words = trimmed.split(/\s+/);
  const output: string[] = [];
  let current = '';

  for (const word of words) {
    if (word.length > maxChars) {
      if (current) {
        output.push(current);
        current = '';
      }
      for (let index = 0; index < word.length; index += maxChars) {
        output.push(word.slice(index, index + maxChars));
      }
      continue;
    }

    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) output.push(current);
      current = word;
    }
  }

  if (current) output.push(current);
  return output.length > 0 ? output : [''];
}

/** Keeps explicit newlines from prescriptions and wraps long lines. */
function wrapBlock(text: string, maxChars: number): string[] {
  const lines: string[] = [];
  for (const rawLine of text.replace(/\r\n?/g, '\n').split('\n')) {
    lines.push(...wrapLine(rawLine, maxChars));
  }
  return lines;
}

interface PdfPageHeaderOptions {
  pageNumber: number;
  title: string;
  subtitle: string;
  badge: string;
}

/** Shared maroon header band used by invoices and prescriptions. */
function headerCommands({ pageNumber, title, subtitle, badge }: PdfPageHeaderOptions): string[] {
  const commands: string[] = [];
  commands.push(`${colorOp(MAROON)}\n0 742 ${PAGE_WIDTH} 100 re\nf`);
  commands.push(`${colorOp(SOFT)}\n0 692 ${PAGE_WIDTH} 50 re\nf`);
  commands.push(`${colorOp(CORAL)}\n0 689 ${PAGE_WIDTH} 3 re\nf`);

  commands.push(textCommands({ text: 'DARUL SHIFA', x: MARGIN, y: 804, size: 24, font: 'F2', color: WHITE }));
  commands.push(
    textCommands({ text: subtitle, x: MARGIN, y: 782, size: 10, color: SOFT }),
  );
  commands.push(
    textCommands({
      text: title,
      x: pageNumber === 1 ? 472 : 366,
      y: 804,
      size: pageNumber === 1 ? 13 : 11,
      font: 'F2',
      color: WHITE,
    }),
  );
  commands.push(
    textCommands({
      text: badge,
      x: pageNumber === 1 ? 468 : 440,
      y: 786,
      size: 8,
      color: SOFT,
    }),
  );
  return commands;
}

/** Assembles one or more pre-rendered page content streams into a valid PDF. */
function assemblePdf(pageContents: string[]): string {
  const pages = pageContents.length > 0 ? pageContents : [''];
  const firstPageObject = 5;
  const kids = pages.map((_, index) => `${firstPageObject + index * 2} 0 R`).join(' ');

  const objects: string[] = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
  ];

  pages.forEach((content, index) => {
    const contentObject = firstPageObject + index * 2 + 1;
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObject} 0 R >>`,
    );
    objects.push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  });

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];

  objects.forEach((body, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (const offset of offsets) {
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return pdf;
}

function pdfStringToBytes(pdf: string): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(pdf.length);
  for (let index = 0; index < pdf.length; index += 1) {
    bytes[index] = pdf.charCodeAt(index) & 0xff;
  }
  return bytes;
}

function savePdf(bytes: Uint8Array<ArrayBuffer>, filename: string): void {
  if (typeof window === 'undefined') return;

  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/* -------------------------------------------------------------------------- */
/* Payment receipt / invoice                                                   */
/* -------------------------------------------------------------------------- */

function buildInvoiceContent(receipt: PaymentReceipt): string {
  const commands: string[] = headerCommands({
    pageNumber: 1,
    title: 'INVOICE',
    subtitle: 'Doctor Portal  |  Invoice & Payment Receipt',
    badge: 'BMDC-Verified Care',
  });
  const push = (...extra: string[]) => {
    commands.push(...extra);
  };

  // Title + status
  push(
    textCommands({
      text: 'PAYMENT RECEIPT',
      x: MARGIN,
      y: 712,
      size: 15,
      font: 'F2',
      color: MAROON,
    }),
  );
  push(
    textCommands({
      text: `Status: ${receipt.status.toUpperCase()}`,
      x: 430,
      y: 714,
      size: 10,
      font: 'F2',
      color: receipt.status === 'Paid' ? MAROON : MUTED,
    }),
  );
  push(ruleCommands(686));

  // Two-column info: patient (left) and appointment (right)
  const leftX = MARGIN;
  const rightX = 318;

  push(textCommands({ text: 'PATIENT', x: leftX, y: 664, size: 8, font: 'F2', color: MUTED }));
  push(
    textCommands({
      text: receipt.patient?.name ?? 'Patient record unavailable',
      x: leftX,
      y: 646,
      size: 11,
      font: 'F2',
      color: INK,
    }),
  );
  push(
    textCommands({
      text: receipt.patient?.email ?? '-',
      x: leftX,
      y: 630,
      size: 9.5,
      color: MUTED,
    }),
  );
  push(
    textCommands({
      text: receipt.patient?.phone ? `Phone: ${receipt.patient.phone}` : 'Phone: not provided',
      x: leftX,
      y: 615,
      size: 9.5,
      color: MUTED,
    }),
  );

  push(textCommands({ text: 'APPOINTMENT', x: rightX, y: 664, size: 8, font: 'F2', color: MUTED }));
  if (receipt.appointment) {
    const appointment = receipt.appointment;
    push(
      textCommands({
        text: formatSlotDate(appointment.date),
        x: rightX,
        y: 646,
        size: 11,
        font: 'F2',
        color: INK,
      }),
    );
    push(
      textCommands({
        text: `${appointment.timeSlot} (Bangladesh Standard Time)`,
        x: rightX,
        y: 630,
        size: 9.5,
        color: MUTED,
      }),
    );
    push(
      textCommands({
        text: `${appointment.mode}  |  ${appointment.status}`,
        x: rightX,
        y: 615,
        size: 9.5,
        color: MUTED,
      }),
    );
  } else {
    push(
      textCommands({
        text: 'Appointment details unavailable',
        x: rightX,
        y: 646,
        size: 10,
        color: MUTED,
      }),
    );
  }

  push(ruleCommands(596));

  // Consulting doctor (BMDC registration is mandatory on the invoice)
  push(
    textCommands({ text: 'CONSULTING DOCTOR', x: MARGIN, y: 574, size: 8, font: 'F2', color: MUTED }),
  );
  push(
    textCommands({
      text: receipt.doctor?.name ?? 'Doctor record unavailable',
      x: MARGIN,
      y: 556,
      size: 12,
      font: 'F2',
      color: INK,
    }),
  );
  push(
    textCommands({
      text: `BMDC Registration No: ${receipt.doctor?.registrationNumber ?? 'Verified on file'}`,
      x: MARGIN,
      y: 539,
      size: 10,
      font: 'F2',
      color: MAROON,
    }),
  );
  push(
    textCommands({
      text:
        [receipt.doctor?.department, receipt.doctor?.clinicAffiliation]
          .filter(Boolean)
          .join('  |  ') || 'Darul Shifa partner clinic',
      x: MARGIN,
      y: 523,
      size: 9.5,
      color: MUTED,
    }),
  );

  push(ruleCommands(504));

  // Payment summary
  push(
    textCommands({ text: 'PAYMENT SUMMARY', x: MARGIN, y: 482, size: 8, font: 'F2', color: MUTED }),
  );
  push(textCommands({ text: 'Description', x: MARGIN, y: 460, size: 8.5, color: MUTED }));
  push(textCommands({ text: 'Details', x: 474, y: 460, size: 8.5, color: MUTED }));
  push(ruleCommands(450));

  const summaryRows: Array<{ label: string; value: string }> = [
    { label: 'Consultation Fee', value: formatBdtAmount(receipt.amount) },
    { label: 'Currency', value: `${receipt.currency.toUpperCase()} (Bangladeshi Taka)` },
    { label: 'Consultation Mode', value: receipt.appointment?.mode ?? '-' },
    { label: 'Booking Reference', value: receipt.bookingRef },
    { label: 'Transaction ID', value: receipt.tranId },
  ];

  let rowY = 430;
  for (const row of summaryRows) {
    push(textCommands({ text: row.label, x: MARGIN, y: rowY, size: 10, color: INK }));
    push(textCommands({ text: row.value, x: 474, y: rowY, size: 9.5, color: MUTED }));
    rowY -= 20;
  }

  push(ruleCommands(rowY + 6));

  push(
    textCommands({
      text: 'TOTAL PAID',
      x: MARGIN,
      y: rowY - 16,
      size: 12,
      font: 'F2',
      color: INK,
    }),
  );
  push(
    textCommands({
      text: formatBdtAmount(receipt.amount),
      x: 440,
      y: rowY - 18,
      size: 15,
      font: 'F2',
      color: MAROON,
    }),
  );

  push(
    textCommands({
      text: `Paid on: ${formatDateTime(receipt.paidAt)}`,
      x: MARGIN,
      y: rowY - 40,
      size: 9.5,
      color: MUTED,
    }),
  );
  push(
    textCommands({
      text: `Receipt issued: ${formatDateTime(receipt.createdAt ?? receipt.paidAt)}`,
      x: 318,
      y: rowY - 40,
      size: 9.5,
      color: MUTED,
    }),
  );

  // Footer
  push(ruleCommands(128));
  push(
    textCommands({
      text: 'Amounts are in Bangladeshi Taka (BDT). Payments are processed securely by Stripe.',
      x: MARGIN,
      y: 110,
      size: 8.5,
      color: MUTED,
    }),
  );
  push(
    textCommands({
      text: 'This is a computer-generated receipt and does not require a physical signature.',
      x: MARGIN,
      y: 96,
      size: 8.5,
      color: MUTED,
    }),
  );
  push(
    textCommands({
      text: 'Darul Shifa Doctor Portal  |  support@darulshifa.com  |  Banani, Dhaka 1213',
      x: MARGIN,
      y: 78,
      size: 8.5,
      font: 'F2',
      color: MAROON,
    }),
  );
  push(
    textCommands({
      text: 'Verify your doctor at darul-shifa.vercel.app/doctors',
      x: MARGIN,
      y: 64,
      size: 8,
      color: MUTED,
    }),
  );

  return commands.join('\n');
}

/** Builds the raw PDF document string for a payment receipt. */
export function buildInvoicePdf(receipt: PaymentReceipt): string {
  return assemblePdf([buildInvoiceContent(receipt)]);
}

/** Converts the invoice PDF string into bytes (all generated content is ASCII). */
export function buildInvoicePdfBytes(receipt: PaymentReceipt): Uint8Array<ArrayBuffer> {
  return pdfStringToBytes(buildInvoicePdf(receipt));
}

/** Triggers a browser download of the invoice PDF for a paid receipt. */
export function downloadInvoicePdf(receipt: PaymentReceipt): void {
  const safeTranId = receipt.tranId.replace(/[^A-Za-z0-9_-]/g, '');
  savePdf(buildInvoicePdfBytes(receipt), `darul-shifa-invoice-${safeTranId || 'receipt'}.pdf`);
}

/* -------------------------------------------------------------------------- */
/* Prescription + consultation notes                                           */
/* -------------------------------------------------------------------------- */

export interface PrescriptionPdfPatient {
  name: string;
  email?: string | null;
  phone?: string | null;
}

export interface PrescriptionPdfDoctor {
  name: string;
  registrationNumber?: string | null;
  department?: string | null;
  clinicAffiliation?: string | null;
}

export interface PrescriptionPdfInput {
  appointmentId: string;
  /** Visit date in `YYYY-MM-DD`. */
  date: string;
  /** Chamber time range, e.g. `09:00 - 09:30`. */
  timeSlot: string;
  mode: Mode | string;
  patient: PrescriptionPdfPatient;
  doctor: PrescriptionPdfDoctor;
  symptoms?: string | null;
  prescription: string;
  consultationNotes?: string | null;
  /** ISO timestamp shown as the issue time (defaults to the current time). */
  issuedAt?: string | null;
}

const PRESCRIPTION_ADVICE =
  'Take medicines exactly as prescribed and complete the full course. Contact the clinic if symptoms worsen, and call 999 or go to the nearest emergency department for severe or sudden symptoms. Do not self-medicate.';

const PRESCRIPTION_FOOTER_NOTE =
  'Valid only for the named patient and appointment. Keep this prescription for your records.';

function buildPrescriptionPages(input: PrescriptionPdfInput): string[] {
  const pages: string[][] = [];
  let commands: string[] = [];
  let y = 0;

  const startPage = (pageNumber: number) => {
    commands = headerCommands({
      pageNumber,
      title: pageNumber === 1 ? 'PRESCRIPTION' : 'PRESCRIPTION (CONTINUED)',
      subtitle: 'Doctor Portal  |  Prescription & Consultation Notes',
      badge: 'BMDC-Verified Care',
    });
    y = 666;
  };

  const ensureSpace = (space: number) => {
    if (y - space < BODY_BOTTOM) {
      pages.push(commands);
      startPage(pages.length + 1);
    }
  };

  const writeSection = (title: string, body: string) => {
    ensureSpace(46);
    commands.push(textCommands({ text: title, x: MARGIN, y, size: 8, font: 'F2', color: MUTED }));
    y -= 9;
    commands.push(ruleCommands(y));
    y -= 17;

    for (const line of wrapBlock(body, 92)) {
      ensureSpace(16);
      if (line.trim()) {
        commands.push(textCommands({ text: line, x: MARGIN, y, size: 10, color: INK }));
      }
      y -= LINE_HEIGHT;
    }
    y -= 10;
  };

  /* ---------------------------- Page 1 identity --------------------------- */
  startPage(1);
  const rightX = 318;

  const doctorName = truncate(input.doctor.name || 'Consulting Doctor', 42);
  const registrationLine = input.doctor.registrationNumber
    ? `BMDC Registration No: ${input.doctor.registrationNumber}`
    : 'BMDC registration verified by Darul Shifa';
  const doctorMeta =
    [input.doctor.department, input.doctor.clinicAffiliation].filter(Boolean).join('  |  ') ||
    'Darul Shifa partner clinic';

  commands.push(textCommands({ text: 'CONSULTING DOCTOR', x: MARGIN, y, size: 8, font: 'F2', color: MUTED }));
  commands.push(
    textCommands({ text: doctorName, x: MARGIN, y: y - 18, size: 12, font: 'F2', color: INK }),
  );
  commands.push(
    textCommands({
      text: truncate(registrationLine, 54),
      x: MARGIN,
      y: y - 34,
      size: 10,
      font: 'F2',
      color: MAROON,
    }),
  );
  commands.push(
    textCommands({ text: truncate(doctorMeta, 58), x: MARGIN, y: y - 50, size: 9.5, color: MUTED }),
  );

  commands.push(textCommands({ text: 'PATIENT', x: rightX, y, size: 8, font: 'F2', color: MUTED }));
  commands.push(
    textCommands({
      text: truncate(input.patient.name || 'Patient', 30),
      x: rightX,
      y: y - 18,
      size: 11,
      font: 'F2',
      color: INK,
    }),
  );
  commands.push(
    textCommands({
      text: truncate(input.patient.email || 'Email not provided', 34),
      x: rightX,
      y: y - 34,
      size: 9.5,
      color: MUTED,
    }),
  );
  commands.push(
    textCommands({
      text: input.patient.phone
        ? `Phone: ${truncate(input.patient.phone, 26)}`
        : 'Phone: not provided',
      x: rightX,
      y: y - 50,
      size: 9.5,
      color: MUTED,
    }),
  );

  y -= 68;
  commands.push(ruleCommands(y));
  y -= 18;
  commands.push(
    textCommands({ text: `Date: ${formatSlotDate(input.date)}`, x: MARGIN, y, size: 10, font: 'F2', color: INK }),
  );
  commands.push(
    textCommands({ text: `Time: ${input.timeSlot} (BST)`, x: rightX, y, size: 9.5, color: MUTED }),
  );
  y -= 16;
  commands.push(
    textCommands({ text: `Mode: ${input.mode} consultation`, x: MARGIN, y, size: 9.5, color: MUTED }),
  );
  commands.push(
    textCommands({
      text: `Appointment Ref: ${truncate(input.appointmentId, 26)}`,
      x: rightX,
      y,
      size: 9.5,
      color: MUTED,
    }),
  );
  y -= 16;
  commands.push(ruleCommands(y));
  y -= 22;

  /* ------------------------------- Sections ------------------------------- */
  if (input.symptoms?.trim()) {
    writeSection('SYMPTOMS REPORTED', input.symptoms.trim());
  }
  writeSection('PRESCRIPTION (Rx)', input.prescription.trim());
  if (input.consultationNotes?.trim()) {
    writeSection('CONSULTATION NOTES', input.consultationNotes.trim());
  }

  /* ---------------------------- Advice + issue --------------------------- */
  ensureSpace(84);
  y -= 2;
  commands.push(ruleCommands(y));
  y -= 20;
  commands.push(
    textCommands({ text: 'ADVICE & FOLLOW-UP', x: MARGIN, y, size: 8, font: 'F2', color: MUTED }),
  );
  y -= 16;
  for (const line of wrapBlock(PRESCRIPTION_ADVICE, 100)) {
    ensureSpace(14);
    commands.push(textCommands({ text: line, x: MARGIN, y, size: 9, color: MUTED }));
    y -= 12.5;
  }

  y -= 12;
  ensureSpace(18);
  commands.push(
    textCommands({
      text: `Issued on: ${formatDateTime(input.issuedAt ?? new Date().toISOString())}`,
      x: MARGIN,
      y,
      size: 8.5,
      color: MUTED,
    }),
  );

  pages.push(commands);
  const totalPages = pages.length;

  return pages.map((pageCommands, index) => {
    const pageNumber = index + 1;
    pageCommands.push(ruleCommands(96));
    pageCommands.push(
      textCommands({ text: PRESCRIPTION_FOOTER_NOTE, x: MARGIN, y: 80, size: 8.5, color: MUTED }),
    );
    pageCommands.push(
      textCommands({
        text: 'Darul Shifa Doctor Portal  |  support@darulshifa.com  |  Banani, Dhaka 1213',
        x: MARGIN,
        y: 64,
        size: 8.5,
        font: 'F2',
        color: MAROON,
      }),
    );
    pageCommands.push(
      textCommands({
        text: `Page ${pageNumber} of ${totalPages}`,
        x: 496,
        y: 80,
        size: 8.5,
        color: MUTED,
      }),
    );
    return pageCommands.join('\n');
  });
}

/** Builds the raw PDF document string for a prescription + consultation notes sheet. */
export function buildPrescriptionPdf(input: PrescriptionPdfInput): string {
  return assemblePdf(buildPrescriptionPages(input));
}

/** Converts the prescription PDF string into bytes (all generated content is ASCII). */
export function buildPrescriptionPdfBytes(input: PrescriptionPdfInput): Uint8Array<ArrayBuffer> {
  return pdfStringToBytes(buildPrescriptionPdf(input));
}

/** Triggers a browser download of the prescription + notes PDF. */
export function downloadPrescriptionPdf(input: PrescriptionPdfInput): void {
  const safeId = input.appointmentId.replace(/[^A-Za-z0-9_-]/g, '');
  savePdf(
    buildPrescriptionPdfBytes(input),
    `darul-shifa-prescription-${safeId || 'visit'}.pdf`,
  );
}
