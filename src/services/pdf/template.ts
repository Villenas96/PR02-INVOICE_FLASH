import { documentTypeLabel } from "@/lib/documents/labels";
import { createCents, formatEur } from "@/lib/money";
import type { DocumentType } from "@/lib/plan";

export const PDF_PAGE_SIZE = {
  width: 595.28,
  height: 841.89,
} as const;

export const PDF_MARGINS = {
  top: 48,
  right: 48,
  bottom: 48,
  left: 48,
} as const;

/** FACTUM brand book: graphite text and rules, turquoise band, ivory fills. */
export const PDF_THEME = {
  accentHex: "#252A34",
  textHex: "#252A34",
  mutedHex: "#5E6370",
  borderHex: "#E6E2D9",
  bandHex: "#20B8A6",
  inkHex: "#0B7468",
  softHex: "#DDF4F0",
  zebraHex: "#FBFAF7",
} as const;

const FIRST_PAGE_LINE_CAPACITY = 12;
const SINGLE_PAGE_LINE_CAPACITY = 8;
const CONTINUATION_LINE_CAPACITY = 25;
const LAST_PAGE_LINE_CAPACITY = 14;
const TABLE_HEADER_HEIGHT = 24;
const TABLE_ROW_HEIGHT = 22;

/** Payment and notes boxes, as drawn by the renderer. */
const BOX_LINE_HEIGHT = 13;
/** Lowest baseline of a box's last line that still clears the page number. */
const BOX_LAST_LINE_Y = 54;
/** Where the boxes start when their text is short enough. */
const BOX_DEFAULT_Y = 200;
/** Where the boxes start on a page that only carries them. */
const BOX_PAGE_Y = 746;
/** Distance from the first totals line to the boxes under the total bar. */
const BOX_TOTALS_GAP = 60;
/** Heading plus two lines: below this, notes start on the next page. */
const MIN_NOTES_LINES = 3;
const RIGHT_COLUMN_X = 310;

export interface DocumentPdfLine {
  position: number;
  description: string;
  quantity: string;
  /** Printed next to the quantity when present (FR-030). */
  unit?: string | null;
  unitPriceCents: number;
  taxRate: string;
  /** Frozen tax name; documents issued before tax types were IVA. */
  taxName?: string;
  lineSubtotalCents: number;
  lineTaxCents: number;
  lineTotalCents: number;
  /** Groups lines per delivery note when invoicing several (US9-AC4). */
  sectionLabel?: string | null;
  /** Layout-only row announcing a section; never part of the totals. */
  heading?: boolean;
}

export interface DocumentPdfParty {
  legalName: string;
  /** Always present for the issuer and for invoice clients; a proforma
   * client may lack it (proformas carry no fiscal validity). */
  taxId: string | null;
  addressLines: string[];
  /** Printed for the issuer only: documents never show the client's email
   * (FR-006), even though the client snapshot keeps it for sending. */
  email?: string | null;
  /** Intrinsic size of the embedded logo, when there is one. */
  logo?: { width: number; height: number } | null;
}

/** Collection method frozen at issue (FR-022, FR-026). */
export interface DocumentPdfPayment {
  kind: string;
  label: string;
  holder?: string;
  iban?: string;
  bic?: string;
  phone?: string;
  email_or_url?: string;
  instructions?: string;
}

export interface DocumentPdfReceiptDetails {
  sourceInvoiceFullNumber: string;
  paymentDate: string;
}

export interface DocumentPdfInput {
  documentType: DocumentType;
  fullNumber: string;
  issueDate: string;
  dueDate?: string | null;
  /** Quotes print their validity instead of a due date (FR-035). */
  validUntil?: string | null;
  currency: "EUR";
  issuer: DocumentPdfParty;
  client: DocumentPdfParty;
  lines: DocumentPdfLine[];
  subtotalCents: number;
  /** `name` is missing on documents issued before tax types existed:
   * they were all IVA. */
  taxBreakdown: Array<{
    name?: string;
    rate: string;
    baseCents: number;
    taxCents: number;
  }>;
  retentionRate: string;
  retentionCents: number;
  totalCents: number;
  notes?: string | null;
  /** Invoices only: frozen collection method for the payment block. */
  payment?: DocumentPdfPayment | null;
  /** Only present (and only used) for receipts. */
  receipt?: DocumentPdfReceiptDetails;
  /** Diagonal mark on every page; only the wizard's sample sets it (FR-049). */
  watermark?: string | null;
}

export interface PdfTextElement {
  kind: "text";
  role: string;
  text: string;
  x: number;
  y: number;
}

export interface PdfTableElement {
  kind: "table";
  role: "line_table";
  headers: string[];
  rows: Array<{
    position: number;
    cells: string[];
  }>;
  x: number;
  y: number;
  width: number;
}

export interface PdfImageElement {
  kind: "image";
  role: "issuer_logo" | "client_logo";
  x: number;
  y: number;
  width: number;
  height: number;
}

export type PdfLayoutElement =
  | PdfImageElement
  | PdfTableElement
  | PdfTextElement;

const ISSUER_LOGO_BOX = { width: 150, height: 48, top: 805 } as const;
const CLIENT_LOGO_BOX = { width: 110, height: 36, top: 740 } as const;
const WRAP_CHARACTERS = 52;

export interface DocumentPdfLayout {
  pageSize: typeof PDF_PAGE_SIZE;
  margins: typeof PDF_MARGINS;
  theme: typeof PDF_THEME;
  pages: Array<{
    elements: PdfLayoutElement[];
  }>;
}

function formatDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    throw new TypeError("La fecha del documento debe usar YYYY-MM-DD.");
  }
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function formatPercentage(value: string): string {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    throw new TypeError("El porcentaje del documento no es válido.");
  }
  return new Intl.NumberFormat("es-ES", {
    maximumFractionDigits: 2,
  }).format(numeric);
}

function formatQuantity(value: string): string {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    throw new TypeError("La cantidad de la línea no es válida.");
  }
  return new Intl.NumberFormat("es-ES", {
    maximumFractionDigits: 3,
  }).format(numeric);
}

function formatMoney(value: number): string {
  return formatEur(createCents(value));
}

function partyDetails(
  party: DocumentPdfParty,
  { includeEmail }: { includeEmail: boolean },
): string {
  return [
    party.legalName,
    ...(party.taxId ? [`NIF: ${party.taxId}`] : []),
    ...party.addressLines,
    ...(includeEmail && party.email ? [party.email] : []),
  ].join("\n");
}

function issuerDetails(party: DocumentPdfParty): string {
  return partyDetails(party, { includeEmail: true });
}

function clientDetails(party: DocumentPdfParty): string {
  return partyDetails(party, { includeEmail: false });
}

/** Inserts a heading row whenever the section label changes. */
export function withSectionHeadings(
  lines: readonly DocumentPdfLine[],
): DocumentPdfLine[] {
  const rows: DocumentPdfLine[] = [];
  let current: string | null = null;
  for (const line of lines) {
    const label = line.sectionLabel ?? null;
    if (label && label !== current) {
      rows.push({
        position: line.position,
        description: label,
        quantity: "0",
        unitPriceCents: 0,
        taxRate: "0",
        lineSubtotalCents: 0,
        lineTaxCents: 0,
        lineTotalCents: 0,
        heading: true,
      });
    }
    current = label;
    rows.push(line);
  }
  return rows;
}

function paginateLines(lines: DocumentPdfLine[]): DocumentPdfLine[][] {
  if (lines.length === 0) {
    throw new RangeError("El PDF debe contener al menos una línea.");
  }
  if (lines.length <= SINGLE_PAGE_LINE_CAPACITY) {
    return [lines];
  }

  const firstPageCount =
    lines.length <= FIRST_PAGE_LINE_CAPACITY
      ? SINGLE_PAGE_LINE_CAPACITY
      : FIRST_PAGE_LINE_CAPACITY;
  const pages = [lines.slice(0, firstPageCount)];
  let cursor = firstPageCount;

  while (lines.length - cursor > LAST_PAGE_LINE_CAPACITY) {
    const remaining = lines.length - cursor;
    const pageSize = Math.min(
      CONTINUATION_LINE_CAPACITY,
      remaining - LAST_PAGE_LINE_CAPACITY,
    );
    pages.push(lines.slice(cursor, cursor + pageSize));
    cursor += pageSize;
  }

  pages.push(lines.slice(cursor));
  return pages;
}

/** Fits an image inside a box without distorting it (R10, scaleToFit). */
export function scaleToFit(
  size: { width: number; height: number },
  box: { width: number; height: number },
): { width: number; height: number } {
  const ratio = Math.min(box.width / size.width, box.height / size.height);
  return { width: size.width * ratio, height: size.height * ratio };
}

function logoElement(
  role: PdfImageElement["role"],
  logo: { width: number; height: number },
  box: { width: number; height: number; top: number },
  x: number,
): PdfImageElement {
  const size = scaleToFit(logo, box);
  return { kind: "image", role, x, y: box.top - size.height, ...size };
}

/** Cuts a word that no line could hold (a long URL, for example). */
function splitLongWord(word: string, width: number): string[] {
  const characters = [...word];
  const pieces: string[] = [];
  for (let start = 0; start < characters.length; start += width) {
    pieces.push(characters.slice(start, start + width).join(""));
  }
  return pieces;
}

function wrapText(text: string, width = WRAP_CHARACTERS): string[] {
  return text.split("\n").flatMap((paragraph) => {
    const lines: string[] = [];
    let current = "";
    const words = paragraph
      .split(/\s+/)
      .filter(Boolean)
      .flatMap((word) => splitLongWord(word, width));
    for (const word of words) {
      if (current && `${current} ${word}`.length > width) {
        lines.push(current);
        current = word;
      } else {
        current = current ? `${current} ${word}` : word;
      }
    }
    lines.push(current);
    return lines;
  });
}

function formatIban(iban: string): string {
  return iban.replace(/(.{4})(?=.)/g, "$1 ");
}

function paymentLines(input: DocumentPdfInput): string[] {
  const lines = [
    `Importe: ${formatMoney(input.totalCents)}`,
    ...(input.dueDate ? [`Vencimiento: ${formatDate(input.dueDate)}`] : []),
  ];
  const payment = input.payment;
  if (payment) {
    switch (payment.kind) {
      case "bank_account":
        lines.push(
          payment.label,
          ...(payment.holder ? [`Titular: ${payment.holder}`] : []),
          ...(payment.iban ? [`IBAN: ${formatIban(payment.iban)}`] : []),
          ...(payment.bic ? [`BIC: ${payment.bic}`] : []),
        );
        break;
      case "bizum":
        lines.push(`Bizum: ${payment.phone ?? ""}`.trim());
        break;
      case "paypal":
        lines.push(`PayPal: ${payment.email_or_url ?? ""}`.trim());
        break;
      case "cash":
        lines.push("Efectivo");
        break;
      default:
        lines.push(
          payment.label,
          ...wrapText(payment.instructions ?? "").filter(Boolean),
        );
    }
  }
  return lines.flatMap((line) =>
    line.length > WRAP_CHARACTERS ? wrapText(line) : [line],
  );
}

interface TextBox {
  role: "payment" | "notes";
  heading: string;
  /** Body lines, already wrapped. */
  lines: string[];
}

/** Lines (heading included) that fit in a box whose first line is at `y`. */
function boxCapacity(y: number): number {
  return Math.max(0, Math.floor((y - BOX_LAST_LINE_Y) / BOX_LINE_HEIGHT) + 1);
}

function boxElement(box: TextBox, x: number, y: number): PdfTextElement {
  return {
    kind: "text",
    role: box.role,
    text: [box.heading, ...box.lines].join("\n"),
    x,
    y,
  };
}

/** Splits a box so each part, heading included, has at most its line limit. */
function splitBox(box: TextBox, firstLimit: number, limit: number): TextBox[] {
  const parts: TextBox[] = [
    { ...box, lines: box.lines.slice(0, firstLimit - 1) },
  ];
  for (
    let cursor = firstLimit - 1;
    cursor < box.lines.length;
    cursor += limit - 1
  ) {
    parts.push({
      ...box,
      heading: `${box.heading} (continuación)`,
      lines: box.lines.slice(cursor, cursor + limit - 1),
    });
  }
  return parts;
}

/**
 * Places the payment and notes boxes below the totals. Text that does not fit
 * there continues on extra pages, two columns per page, so nothing is ever
 * printed outside the sheet or over the page number.
 */
function layoutClosingBoxes(
  payment: TextBox | null,
  notes: TextBox | null,
  totalsY: number,
): { lastPage: PdfTextElement[]; extraPages: PdfTextElement[][] } {
  const height = (box: TextBox | null) => (box ? box.lines.length + 1 : 0);
  const tallest = Math.max(height(payment), height(notes));
  const highestY = totalsY - BOX_TOTALS_GAP;
  // Short texts keep their usual place; longer ones first use the free space
  // between it and the totals.
  const y = Math.min(
    highestY,
    Math.max(BOX_DEFAULT_Y, BOX_LAST_LINE_Y + (tallest - 1) * BOX_LINE_HEIGHT),
  );
  const capacity = boxCapacity(y);
  const pageCapacity = boxCapacity(BOX_PAGE_Y);
  const lastPage: PdfTextElement[] = [];
  const pending: TextBox[] = [];

  if (payment) {
    if (height(payment) <= capacity) {
      lastPage.push(boxElement(payment, PDF_MARGINS.left, y));
    } else {
      pending.push(...splitBox(payment, pageCapacity, pageCapacity));
    }
  }
  if (notes) {
    // Notes never go ahead of a payment block that moved to the next page.
    const startsHere =
      pending.length === 0 &&
      capacity >= Math.min(height(notes), MIN_NOTES_LINES);
    const [first, ...rest] = splitBox(
      notes,
      startsHere ? capacity : pageCapacity,
      pageCapacity,
    );
    if (first && startsHere) {
      lastPage.push(
        boxElement(first, payment ? RIGHT_COLUMN_X : PDF_MARGINS.left, y),
      );
    } else if (first) {
      pending.push(first);
    }
    pending.push(...rest);
  }

  const extraPages: PdfTextElement[][] = [];
  for (let index = 0; index < pending.length; index += 2) {
    extraPages.push(
      pending
        .slice(index, index + 2)
        .map((box, column) =>
          boxElement(
            box,
            column === 0 ? PDF_MARGINS.left : RIGHT_COLUMN_X,
            BOX_PAGE_Y,
          ),
        ),
    );
  }
  return { lastPage, extraPages };
}

function lineTable(lines: DocumentPdfLine[], y: number): PdfTableElement {
  return {
    kind: "table",
    role: "line_table",
    headers: ["Concepto", "Cantidad", "Precio unitario", "Impuesto", "Total"],
    rows: lines.map((line) => ({
      position: line.position,
      cells: line.heading
        ? [line.description, "", "", "", ""]
        : [
            line.description,
            line.unit
              ? `${formatQuantity(line.quantity)} ${line.unit}`
              : formatQuantity(line.quantity),
            formatMoney(line.unitPriceCents),
            `${line.taxName ?? "IVA"} ${formatPercentage(line.taxRate)} %`,
            formatMoney(line.lineTotalCents),
          ],
    })),
    x: PDF_MARGINS.left,
    y,
    width: PDF_PAGE_SIZE.width - PDF_MARGINS.left - PDF_MARGINS.right,
  };
}

function pageFooter(page: number, pageCount: number): PdfTextElement {
  return {
    kind: "text",
    role: "page_footer",
    text: `Página ${page} de ${pageCount}`,
    x: PDF_MARGINS.left,
    y: 28,
  };
}

function taxBreakdownText(input: DocumentPdfInput): string {
  return input.taxBreakdown
    .map(
      (entry) =>
        `${entry.name ?? "IVA"} ${formatPercentage(entry.rate)} %    ${formatMoney(entry.taxCents)}`,
    )
    .join("\n");
}

function totalsText(input: DocumentPdfInput): string {
  return [
    `Base imponible    ${formatMoney(input.subtotalCents)}`,
    `Retención IRPF (${formatPercentage(input.retentionRate)} %)    -${formatMoney(input.retentionCents)}`,
    `Total    ${formatMoney(input.totalCents)}`,
  ].join("\n");
}

export function documentTitle(
  documentType: DocumentPdfInput["documentType"],
): string {
  return documentTypeLabel(documentType);
}

function buildReceiptPdfLayout(input: DocumentPdfInput): DocumentPdfLayout {
  const receipt = input.receipt;
  if (!receipt) {
    throw new Error("Falta la información de pago para el PDF del recibo.");
  }

  const title = documentTitle("receipt");
  const elements: PdfLayoutElement[] = [
    {
      kind: "text",
      role: "brand",
      text: input.issuer.legalName,
      x: PDF_MARGINS.left,
      y: 790,
    },
    {
      kind: "text",
      role: "document_title",
      text: title,
      x: PDF_MARGINS.left,
      y: 744,
    },
    {
      kind: "text",
      role: "document_number",
      text: `${title} ${input.fullNumber}`,
      x: PDF_PAGE_SIZE.width - PDF_MARGINS.right,
      y: 752,
    },
    {
      kind: "text",
      role: "issuer_heading",
      text: "Emisor",
      x: PDF_MARGINS.left,
      y: 686,
    },
    {
      kind: "text",
      role: "issuer_details",
      text: issuerDetails(input.issuer),
      x: PDF_MARGINS.left,
      y: 666,
    },
    {
      kind: "text",
      role: "client_heading",
      text: "Cliente",
      x: 310,
      y: 686,
    },
    {
      kind: "text",
      role: "client_details",
      text: clientDetails(input.client),
      x: 310,
      y: 666,
    },
    {
      kind: "text",
      role: "receipt_invoice_reference",
      text: `Factura relacionada\n${receipt.sourceInvoiceFullNumber}`,
      x: PDF_MARGINS.left,
      y: 558,
    },
    {
      kind: "text",
      role: "receipt_payment_date",
      text: `Fecha de pago\n${formatDate(receipt.paymentDate)}`,
      x: 310,
      y: 558,
    },
    {
      kind: "text",
      role: "totals",
      text: `Importe cobrado    ${formatMoney(input.totalCents)}`,
      x: PDF_MARGINS.left,
      y: 480,
    },
    pageFooter(1, 1),
  ];

  return {
    pageSize: PDF_PAGE_SIZE,
    margins: PDF_MARGINS,
    theme: PDF_THEME,
    pages: [{ elements }],
  };
}

export function buildDocumentPdfLayout(
  input: DocumentPdfInput,
): DocumentPdfLayout {
  if (input.currency !== "EUR") {
    throw new RangeError("El renderizador v1 solo admite importes en EUR.");
  }

  if (input.documentType === "receipt") {
    return buildReceiptPdfLayout(input);
  }

  const linePages = paginateLines(withSectionHeadings(input.lines));
  const title = documentTitle(input.documentType);
  let extraPages: PdfTextElement[][] = [];
  const pages = linePages.map((pageLines, pageIndex) => {
    const isFirstPage = pageIndex === 0;
    const isLastPage = pageIndex === linePages.length - 1;
    const tableY = isFirstPage ? 500 : 746;
    const elements: PdfLayoutElement[] = [];

    if (isFirstPage) {
      // The issuer's logo heads the document (FR-024); without one, the
      // product wordmark keeps its place.
      elements.push(
        input.issuer.logo
          ? logoElement(
              "issuer_logo",
              input.issuer.logo,
              ISSUER_LOGO_BOX,
              PDF_MARGINS.left,
            )
          : {
              kind: "text",
              role: "brand",
              // Issuer first (FR-027): without a logo, its name heads the page.
              text: input.issuer.legalName,
              x: PDF_MARGINS.left,
              y: 790,
            },
        {
          kind: "text",
          role: "document_title",
          text: title,
          x: PDF_MARGINS.left,
          y: 744,
        },
      );
      if (input.client.logo) {
        elements.push(
          logoElement("client_logo", input.client.logo, CLIENT_LOGO_BOX, 310),
        );
      }

      if (
        input.documentType === "proforma" ||
        input.documentType === "quote" ||
        input.documentType === "delivery_note"
      ) {
        elements.push({
          kind: "text",
          role: "fiscal_notice",
          text: "Documento sin validez fiscal de factura.",
          x: PDF_MARGINS.left,
          y: 724,
        });
      }
    }

    elements.push({
      kind: "text",
      role: "document_number",
      text: `${title} ${input.fullNumber}`,
      x: PDF_PAGE_SIZE.width - PDF_MARGINS.right,
      y: isFirstPage ? 752 : 790,
    });

    if (isFirstPage) {
      elements.push(
        {
          kind: "text",
          role: "issuer_heading",
          text: "Emisor",
          x: PDF_MARGINS.left,
          y: 686,
        },
        {
          kind: "text",
          role: "issuer_details",
          text: issuerDetails(input.issuer),
          x: PDF_MARGINS.left,
          y: 666,
        },
        {
          kind: "text",
          role: "client_heading",
          text: "Cliente",
          x: 310,
          y: 686,
        },
        {
          kind: "text",
          role: "client_details",
          text: clientDetails(input.client),
          x: 310,
          y: 666,
        },
        {
          kind: "text",
          role: "issue_date",
          text: `Fecha de emisión\n${formatDate(input.issueDate)}`,
          x: PDF_MARGINS.left,
          y: 558,
        },
        {
          kind: "text",
          role: "due_date",
          text:
            input.documentType === "quote"
              ? `Válido hasta\n${input.validUntil ? formatDate(input.validUntil) : "-"}`
              : `Fecha de vencimiento\n${input.dueDate ? formatDate(input.dueDate) : "-"}`,
          x: 310,
          y: 558,
        },
      );
    }

    elements.push(lineTable(pageLines, tableY));

    if (isLastPage) {
      const tableBottom =
        tableY - TABLE_HEADER_HEIGHT - pageLines.length * TABLE_ROW_HEIGHT;
      const summaryY = tableBottom - 30;
      const totalsY =
        summaryY - Math.max(input.taxBreakdown.length, 1) * 14 - 18;
      elements.push(
        {
          kind: "text",
          role: "tax_breakdown",
          text: taxBreakdownText(input),
          x: 310,
          y: summaryY,
        },
        {
          kind: "text",
          role: "totals",
          text: totalsText(input),
          x: 310,
          y: totalsY,
        },
      );
      const notes = input.notes?.trim();
      const boxes = layoutClosingBoxes(
        // FR-026: invoices end with a payment block (amount, due date and the
        // frozen collection method).
        input.documentType === "invoice"
          ? { role: "payment", heading: "Pago", lines: paymentLines(input) }
          : null,
        // FR-005: no observations box at all when there are no notes.
        notes
          ? { role: "notes", heading: "Observaciones", lines: wrapText(notes) }
          : null,
        totalsY,
      );
      elements.push(...boxes.lastPage);
      extraPages = boxes.extraPages;
    }

    return { elements };
  });

  for (const boxes of extraPages) {
    pages.push({
      elements: [
        {
          kind: "text",
          role: "document_number",
          text: `${title} ${input.fullNumber}`,
          x: PDF_PAGE_SIZE.width - PDF_MARGINS.right,
          y: 790,
        },
        ...boxes,
      ],
    });
  }
  pages.forEach((page, index) => {
    page.elements.push(pageFooter(index + 1, pages.length));
  });

  return {
    pageSize: PDF_PAGE_SIZE,
    margins: PDF_MARGINS,
    theme: PDF_THEME,
    pages,
  };
}
