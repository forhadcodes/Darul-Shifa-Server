/**
 * Dependency-free PDF generator for Darul Shifa invoices.
 *
 * Produces a valid PDF 1.4 document (A4) using the built-in Helvetica fonts,
 * so the invoice downloads instantly without loading a heavy PDF library.
 * All content is kept ASCII-safe; BDT amounts are written as `BDT 1,200.00`.
 */

import type { PaymentReceipt } from '@/types/payment';
import { formatSlotDate } from '@/lib/format';

const PAGE_WIDTH = 595;
const PAGE_HEIGHT = 842;
const MARGIN = 48;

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

function buildInvoiceContent(receipt: PaymentReceipt): string {
  const commands: string[] = [];
  const push = (command: string, ...extra: string[]) => {
    commands.push(command, ...extra);
  };

  // Header band
  push(`${colorOp(MAROON)}\n0 742 ${PAGE_WIDTH} 100 re\nf`);
  push(`${colorOp(SOFT)}\n0 692 ${PAGE_WIDTH} 50 re\nf`);
  push(`${colorOp(CORAL)}\n0 689 ${PAGE_WIDTH} 3 re\nf`);

  push(textCommands({ text: 'DARUL SHIFA', x: MARGIN, y: 804, size: 24, font: 'F2', color: WHITE }));
  push(
    textCommands({
      text: 'Doctor Portal  |  Invoice & Payment Receipt',
      x: MARGIN,
      y: 782,
      size: 10,
      color: SOFT,
    }),
  );
  push(textCommands({ text: 'INVOICE', x: 474, y: 804, size: 13, font: 'F2', color: WHITE }));
  push(textCommands({ text: 'BMDC-Verified Care', x: 474, y: 786, size: 8, color: SOFT }));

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
  const content = buildInvoiceContent(receipt);
  const streamBody = `<< /Length ${content.length} >>\nstream\n${content}\nendstream`;

  const objects: string[] = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    streamBody,
  ];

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

/** Converts the PDF string into bytes (all generated content is ASCII). */
export function buildInvoicePdfBytes(receipt: PaymentReceipt): Uint8Array<ArrayBuffer> {
  const pdf = buildInvoicePdf(receipt);
  const bytes = new Uint8Array(pdf.length);
  for (let index = 0; index < pdf.length; index += 1) {
    bytes[index] = pdf.charCodeAt(index) & 0xff;
  }
  return bytes;
}

/** Triggers a browser download of the invoice PDF for a paid receipt. */
export function downloadInvoicePdf(receipt: PaymentReceipt): void {
  if (typeof window === 'undefined') return;

  const bytes = buildInvoicePdfBytes(receipt);
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const safeTranId = receipt.tranId.replace(/[^A-Za-z0-9_-]/g, '');
  const link = document.createElement('a');
  link.href = url;
  link.download = `darul-shifa-invoice-${safeTranId || 'receipt'}.pdf`;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
