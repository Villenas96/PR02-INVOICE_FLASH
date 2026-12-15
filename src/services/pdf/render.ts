import fontkit from "@pdf-lib/fontkit";
import {
  degrees,
  PDFDocument,
  type PDFFont,
  type PDFImage,
  type PDFPage,
  rgb,
  StandardFonts,
} from "pdf-lib";
import { NUNITO_BOLD_TTF_BASE64 } from "./fonts/nunito-bold";
import { NUNITO_EXTRABOLD_TTF_BASE64 } from "./fonts/nunito-extrabold";
import { NUNITO_REGULAR_TTF_BASE64 } from "./fonts/nunito-regular";
import {
  buildDocumentPdfLayout,
  type DocumentPdfInput,
  documentTitle,
  type PdfTableElement,
  type PdfTextElement,
} from "./template";

const TABLE_HEADER_HEIGHT = 24;
const TABLE_ROW_HEIGHT = 22;
const TABLE_COLUMN_WIDTHS = [235, 55, 85, 50, 74.28] as const;

function colorFromHex(value: string) {
  const match = /^#([\dA-F]{2})([\dA-F]{2})([\dA-F]{2})$/i.exec(value);
  if (!match) {
    throw new TypeError(`Color hexadecimal no válido: ${value}`);
  }
  return rgb(
    Number.parseInt(match[1] ?? "0", 16) / 255,
    Number.parseInt(match[2] ?? "0", 16) / 255,
    Number.parseInt(match[3] ?? "0", 16) / 255,
  );
}

function normalizePdfText(value: string): string {
  return value
    .replaceAll("\u2011", "-")
    .replaceAll("\u2013", "-")
    .replaceAll("\u2014", "-");
}

type Color = ReturnType<typeof rgb>;

/**
 * Brand fonts (Nunito) with a per-text Helvetica fallback: when a text needs a
 * glyph Nunito lacks, that text is drawn in Helvetica instead (research R12).
 */
interface FontSet {
  regular: PDFFont;
  bold: PDFFont;
  heavy: PDFFont;
  fallbackRegular: PDFFont;
  fallbackBold: PDFFont;
  /** Whether the brand fonts can draw every character of `text`. */
  covers(text: string): boolean;
}

function pick(fonts: FontSet, font: PDFFont, text: string): PDFFont {
  if (fonts.covers(text)) {
    return font;
  }
  return font === fonts.regular ? fonts.fallbackRegular : fonts.fallbackBold;
}

function decodeBase64(value: string): Uint8Array {
  return Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
}

async function embedFonts(document: PDFDocument): Promise<FontSet> {
  const fallbackRegular = await document.embedFont(StandardFonts.Helvetica);
  const fallbackBold = await document.embedFont(StandardFonts.HelveticaBold);
  try {
    document.registerFontkit(fontkit);
    const regularBytes = decodeBase64(NUNITO_REGULAR_TTF_BASE64);
    const regular = await document.embedFont(regularBytes, { subset: true });
    const bold = await document.embedFont(
      decodeBase64(NUNITO_BOLD_TTF_BASE64),
      {
        subset: true,
      },
    );
    const heavy = await document.embedFont(
      decodeBase64(NUNITO_EXTRABOLD_TTF_BASE64),
      { subset: true },
    );
    const coverage = fontkit.create(regularBytes);
    const known = new Map<number, boolean>();
    return {
      regular,
      bold,
      heavy,
      fallbackRegular,
      fallbackBold,
      covers(text) {
        for (const character of text) {
          const codePoint = character.codePointAt(0) ?? 0;
          if (codePoint === 10) {
            continue;
          }
          let has = known.get(codePoint);
          if (has === undefined) {
            has = coverage.hasGlyphForCodePoint(codePoint);
            known.set(codePoint, has);
          }
          if (!has) {
            return false;
          }
        }
        return true;
      },
    };
  } catch {
    return {
      regular: fallbackRegular,
      bold: fallbackBold,
      heavy: fallbackBold,
      fallbackRegular,
      fallbackBold,
      covers: () => true,
    };
  }
}

function truncateText(
  text: string,
  font: PDFFont,
  size: number,
  maxWidth: number,
): string {
  const normalized = normalizePdfText(text);
  if (font.widthOfTextAtSize(normalized, size) <= maxWidth) {
    return normalized;
  }

  let result = normalized;
  while (
    result.length > 1 &&
    font.widthOfTextAtSize(`${result}...`, size) > maxWidth
  ) {
    result = result.slice(0, -1);
  }
  return `${result.trimEnd()}...`;
}

function textStyle(element: PdfTextElement, fonts: FontSet) {
  switch (element.role) {
    case "brand":
      return {
        font: fonts.heavy,
        size: 13,
        lineHeight: 15,
        align: "left" as const,
      };
    case "document_title":
      return {
        font: fonts.heavy,
        size: 30,
        lineHeight: 32,
        align: "left" as const,
      };
    case "document_number":
      return {
        font: fonts.heavy,
        size: 11,
        lineHeight: 13,
        align: "right" as const,
      };
    case "issuer_heading":
    case "client_heading":
      return {
        font: fonts.heavy,
        size: 8,
        lineHeight: 10,
        align: "left" as const,
      };
    case "page_footer":
      return {
        font: fonts.regular,
        size: 8,
        lineHeight: 10,
        align: "left" as const,
      };
    case "totals":
      return {
        font: fonts.bold,
        size: 10,
        lineHeight: 18,
        align: "left" as const,
      };
    case "notes":
    case "payment":
      return {
        font: fonts.regular,
        size: 9,
        lineHeight: 13,
        align: "left" as const,
      };
    default:
      return {
        font: fonts.regular,
        size: 9,
        lineHeight: 13,
        align: "left" as const,
      };
  }
}

/** Widest payment/notes box: one column of the A4 page. */
const BOX_MAX_WIDTH = 247;

/** Two-line «label / value» blocks whose label reads as a small heading. */
const DATE_ROLES = new Set([
  "issue_date",
  "due_date",
  "receipt_invoice_reference",
  "receipt_payment_date",
]);

interface Palette {
  accent: Color;
  text: Color;
  muted: Color;
  border: Color;
  band: Color;
  ink: Color;
  soft: Color;
  zebra: Color;
}

/** Turquoise band across the top of every page (A4 board). */
function drawBand(page: PDFPage, colors: Palette): void {
  const { width, height } = page.getSize();
  page.drawRectangle({
    x: 0,
    y: height - 10,
    width,
    height: 10,
    color: colors.band,
  });
}

function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter((word) => /^\p{L}/u.test(word))
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase() ?? "")
      .join("") || "·"
  );
}

/** Issuer without a logo: graphite initials badge next to its name. */
function drawBrand(
  page: PDFPage,
  element: PdfTextElement,
  fonts: FontSet,
  colors: Palette,
): void {
  const badge = 30;
  const label = initials(element.text);
  const badgeFont = pick(fonts, fonts.heavy, label);
  page.drawRectangle({
    x: element.x,
    y: element.y - 9,
    width: badge,
    height: badge,
    color: colors.accent,
  });
  page.drawText(label, {
    x: element.x + (badge - badgeFont.widthOfTextAtSize(label, 11)) / 2,
    y: element.y + 1.5,
    font: badgeFont,
    size: 11,
    color: rgb(1, 1, 1),
  });
  const font = pick(fonts, fonts.heavy, element.text);
  page.drawText(truncateText(element.text, font, 13, 230), {
    x: element.x + badge + 10,
    y: element.y + 1,
    font,
    size: 13,
    color: colors.text,
  });
}

/** Totals: the last line («Total …») sits in a graphite bar. */
function drawTotals(
  page: PDFPage,
  element: PdfTextElement,
  fonts: FontSet,
  colors: Palette,
  highlightLast = true,
): void {
  const lines = normalizePdfText(element.text).split("\n");
  const right = page.getSize().width - 48;
  lines.forEach((line, index) => {
    // The template spaces breakdown rows 14pt apart and totals rows 18pt.
    const y = element.y - index * (highlightLast ? 18 : 14);
    const isTotal = highlightLast && index === lines.length - 1;
    const [label = line, amount = ""] = line.split(/\s{2,}/);
    const font = pick(
      fonts,
      isTotal ? fonts.heavy : highlightLast ? fonts.bold : fonts.regular,
      line,
    );
    const size = isTotal ? 12 : 10;
    if (isTotal) {
      page.drawRectangle({
        x: element.x - 8,
        y: y - 7,
        width: right - element.x + 8,
        height: 22,
        color: colors.accent,
      });
    }
    const color = isTotal ? rgb(1, 1, 1) : colors.text;
    page.drawText(label, { x: element.x, y, font, size, color });
    page.drawText(amount, {
      x: right - 8 - font.widthOfTextAtSize(amount, size),
      y,
      font,
      size,
      color,
    });
  });
}

function drawTextElement(
  page: PDFPage,
  element: PdfTextElement,
  fonts: FontSet,
  colors: Palette,
): void {
  if (element.role === "brand") {
    drawBrand(page, element, fonts, colors);
    return;
  }
  if (element.role === "totals") {
    drawTotals(page, element, fonts, colors);
    return;
  }
  if (element.role === "tax_breakdown") {
    drawTotals(page, element, fonts, colors, false);
    return;
  }
  const style = textStyle(element, fonts);
  const color = element.role.endsWith("_heading")
    ? colors.ink
    : element.role === "page_footer" || element.role === "fiscal_notice"
      ? colors.muted
      : colors.text;
  const lines = normalizePdfText(element.text).split("\n");

  // Payment and notes sit in a boxed column: shrink the text when a line is
  // wider than the box so nothing spills out (content is never cut).
  let size = style.size;
  if (element.role === "payment" || element.role === "notes") {
    const measure = (fontSize: number) =>
      Math.max(
        ...lines.map((line, index) =>
          pick(
            fonts,
            index === 0 && lines.length > 1 ? fonts.heavy : style.font,
            line,
          ).widthOfTextAtSize(line, fontSize),
        ),
      );
    const maxTextWidth = BOX_MAX_WIDTH - 20;
    const natural = measure(style.size);
    if (natural > maxTextWidth) {
      size = Math.max(6, (style.size * maxTextWidth) / natural);
    }
    const widest = measure(size);
    page.drawRectangle({
      x: element.x - 10,
      y: element.y - (lines.length - 1) * style.lineHeight - 10,
      width: Math.min(widest + 20, BOX_MAX_WIDTH),
      height: (lines.length - 1) * style.lineHeight + 24,
      color: element.role === "payment" ? colors.soft : colors.zebra,
      borderColor: element.role === "payment" ? undefined : colors.border,
      borderWidth: element.role === "payment" ? 0 : 0.6,
    });
  }

  lines.forEach((line, index) => {
    // Block headings (first line of payment/notes) use the heavy weight.
    const isLabel =
      index === 0 &&
      lines.length > 1 &&
      (element.role === "payment" ||
        element.role === "notes" ||
        DATE_ROLES.has(element.role));
    const base = isLabel ? fonts.heavy : style.font;
    const font = pick(fonts, base, line);
    const width = font.widthOfTextAtSize(line, size);
    const x = style.align === "right" ? element.x - width : element.x;
    page.drawText(line, {
      x,
      y: element.y - index * style.lineHeight,
      font,
      size,
      color: isLabel && DATE_ROLES.has(element.role) ? colors.ink : color,
    });
  });
}

function drawTable(
  page: PDFPage,
  table: PdfTableElement,
  fonts: FontSet,
  colors: Palette,
): void {
  page.drawRectangle({
    x: table.x,
    y: table.y - TABLE_HEADER_HEIGHT,
    width: table.width,
    height: TABLE_HEADER_HEIGHT,
    color: colors.accent,
  });

  let columnX = table.x;
  table.headers.forEach((header, index) => {
    const columnWidth = TABLE_COLUMN_WIDTHS[index] ?? 0;
    const alignRight = index > 0;
    const font = pick(fonts, fonts.heavy, header);
    const text = truncateText(header, font, 8, columnWidth - 12);
    const textWidth = font.widthOfTextAtSize(text, 8);
    page.drawText(text, {
      x: alignRight ? columnX + columnWidth - textWidth - 6 : columnX + 6,
      y: table.y - 16,
      font,
      size: 8,
      color: rgb(1, 1, 1),
    });
    columnX += columnWidth;
  });

  table.rows.forEach((row, rowIndex) => {
    const rowTop = table.y - TABLE_HEADER_HEIGHT - rowIndex * TABLE_ROW_HEIGHT;
    const rowBottom = rowTop - TABLE_ROW_HEIGHT;
    if (rowIndex % 2 === 1) {
      page.drawRectangle({
        x: table.x,
        y: rowBottom,
        width: table.width,
        height: TABLE_ROW_HEIGHT,
        color: colors.zebra,
      });
    }
    page.drawLine({
      start: { x: table.x, y: rowBottom },
      end: { x: table.x + table.width, y: rowBottom },
      thickness: 0.6,
      color: colors.border,
    });

    let cellX = table.x;
    row.cells.forEach((cell, cellIndex) => {
      const columnWidth = TABLE_COLUMN_WIDTHS[cellIndex] ?? 0;
      const alignRight = cellIndex > 0;
      const font = pick(
        fonts,
        cellIndex === row.cells.length - 1 ? fonts.bold : fonts.regular,
        cell,
      );
      const text = truncateText(cell, font, 8, columnWidth - 12);
      const textWidth = font.widthOfTextAtSize(text, 8);
      page.drawText(text, {
        x: alignRight ? cellX + columnWidth - textWidth - 6 : cellX + 6,
        y: rowBottom + 7,
        font,
        size: 8,
        color: cellIndex === 0 ? colors.text : colors.muted,
      });
      cellX += columnWidth;
    });
  });
}

function drawWatermark(page: PDFPage, text: string, font: PDFFont): void {
  const size = 44;
  const label = normalizePdfText(text);
  const width = font.widthOfTextAtSize(label, size);
  const { width: pageWidth, height: pageHeight } = page.getSize();
  // Centred on the page, rotated 45° around its own midpoint.
  const angle = Math.PI / 4;
  page.drawText(label, {
    x: pageWidth / 2 - (width / 2) * Math.cos(angle),
    y: pageHeight / 2 - (width / 2) * Math.sin(angle),
    font,
    size,
    rotate: degrees(45),
    color: rgb(0.85, 0.2, 0.2),
    opacity: 0.25,
  });
}

export interface PdfLogoAsset {
  bytes: Uint8Array;
  format: "png" | "jpg";
}

export interface PdfAssets {
  issuerLogo?: PdfLogoAsset | null;
  clientLogo?: PdfLogoAsset | null;
}

async function embedLogo(
  document: PDFDocument,
  asset: PdfLogoAsset | null | undefined,
): Promise<PDFImage | null> {
  if (!asset) {
    return null;
  }
  return asset.format === "png"
    ? document.embedPng(asset.bytes)
    : document.embedJpg(asset.bytes);
}

export async function renderDocumentPdf(
  input: DocumentPdfInput,
  assets: PdfAssets = {},
): Promise<Uint8Array> {
  const document = await PDFDocument.create();
  const issuerLogo = await embedLogo(document, assets.issuerLogo);
  const clientLogo = await embedLogo(document, assets.clientLogo);
  // The template only needs each logo's intrinsic size to lay it out.
  const layout = buildDocumentPdfLayout({
    ...input,
    issuer: {
      ...input.issuer,
      logo: issuerLogo
        ? { width: issuerLogo.width, height: issuerLogo.height }
        : null,
    },
    client: {
      ...input.client,
      logo: clientLogo
        ? { width: clientLogo.width, height: clientLogo.height }
        : null,
    },
  });
  const fonts = await embedFonts(document);
  const colors: Palette = {
    accent: colorFromHex(layout.theme.accentHex),
    text: colorFromHex(layout.theme.textHex),
    muted: colorFromHex(layout.theme.mutedHex),
    border: colorFromHex(layout.theme.borderHex),
    band: colorFromHex(layout.theme.bandHex),
    ink: colorFromHex(layout.theme.inkHex),
    soft: colorFromHex(layout.theme.softHex),
    zebra: colorFromHex(layout.theme.zebraHex),
  };

  document.setTitle(`${documentTitle(input.documentType)} ${input.fullNumber}`);
  document.setAuthor("FACTUM");
  document.setCreator("FACTUM");
  document.setProducer("FACTUM");
  document.setSubject("Documento de facturación");
  // Derived from the document's own data (never the wall clock) so that
  // re-rendering the exact same input — e.g. from an immutable issued
  // snapshot — always produces byte-identical output.
  const referenceDate = new Date(`${input.issueDate}T00:00:00.000Z`);
  document.setCreationDate(referenceDate);
  document.setModificationDate(referenceDate);

  for (const pageLayout of layout.pages) {
    const page = document.addPage([
      layout.pageSize.width,
      layout.pageSize.height,
    ]);
    drawBand(page, colors);

    for (const element of pageLayout.elements) {
      if (element.kind === "table") {
        drawTable(page, element, fonts, colors);
      } else if (element.kind === "image") {
        const image = element.role === "issuer_logo" ? issuerLogo : clientLogo;
        if (image) {
          page.drawImage(image, {
            x: element.x,
            y: element.y,
            width: element.width,
            height: element.height,
          });
        }
      } else {
        drawTextElement(page, element, fonts, colors);
      }
    }
    if (input.watermark) {
      drawWatermark(page, input.watermark, fonts.fallbackBold);
    }
  }

  return document.save({ useObjectStreams: false });
}
