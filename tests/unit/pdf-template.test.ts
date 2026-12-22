import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";

import { createCents, formatEur } from "@/lib/money";

import { renderDocumentPdf } from "@/services/pdf/render";
import {
  buildDocumentPdfLayout,
  type DocumentPdfInput,
} from "@/services/pdf/template";
import approvedContent from "../fixtures/pdf/content-parity.approved.json";
import approvedLayout from "../fixtures/pdf/invoice-layout.approved.json";
import invoiceFixture from "../fixtures/pdf/invoice-multipage.json";
import { parityInputs } from "./pdf-parity-inputs";

interface PdfDocumentLine {
  position: number;
  description: string;
  quantity: string;
  unitPriceCents: number;
  taxRate: string;
  lineSubtotalCents: number;
  lineTaxCents: number;
  lineTotalCents: number;
}

interface PdfImageElement {
  kind: "image";
  role: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface PdfTextElement {
  kind: "text";
  role: string;
  text: string;
  x: number;
  y: number;
}

interface PdfTableElement {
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

type PdfLayoutElement = PdfImageElement | PdfTableElement | PdfTextElement;

interface PdfLayout {
  pageSize: {
    width: number;
    height: number;
  };
  margins: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
  theme: {
    accentHex: string;
    textHex: string;
    mutedHex: string;
    borderHex: string;
    bandHex: string;
    inkHex: string;
    softHex: string;
    zebraHex: string;
  };
  pages: Array<{
    elements: PdfLayoutElement[];
  }>;
}

function expandLines(): PdfDocumentLine[] {
  return Array.from(
    { length: invoiceFixture.linePattern.count },
    (_, index) => {
      const position = index + 1;
      const pattern =
        position % 2 === 1
          ? invoiceFixture.linePattern.odd
          : invoiceFixture.linePattern.even;

      return {
        position,
        description: `${invoiceFixture.linePattern.descriptionPrefix} ${position.toString().padStart(2, "0")}`,
        ...pattern,
      };
    },
  );
}

function createInput(): DocumentPdfInput {
  const { linePattern: _, ...document } = invoiceFixture;
  return {
    ...document,
    documentType: "invoice",
    currency: "EUR",
    lines: expandLines(),
  };
}

function roles(page: PdfLayout["pages"][number]): string[] {
  return page.elements.map((element) => element.role);
}

function selectedRoles(
  page: PdfLayout["pages"][number],
  expected: readonly string[],
): string[] {
  const pageRoles = new Set(roles(page));
  return expected.filter((role) => pageRoles.has(role));
}

function visibleText(layout: PdfLayout): string[] {
  return layout.pages.flatMap((page) =>
    page.elements.flatMap((element) =>
      element.kind === "text"
        ? [element.text]
        : element.kind === "table"
          ? [...element.headers, ...element.rows.flatMap((row) => row.cells)]
          : [],
    ),
  );
}

function elementByRole(layout: PdfLayout, role: string) {
  return layout.pages
    .flatMap((page) => page.elements)
    .find((element) => element.role === role);
}

function lineTables(layout: PdfLayout): PdfTableElement[] {
  return layout.pages.flatMap((page) =>
    page.elements.filter(
      (element): element is PdfTableElement => element.kind === "table",
    ),
  );
}

describe("professional invoice PDF template", () => {
  it("lays out complete issuer, client and document fiscal blocks", () => {
    const layout = buildDocumentPdfLayout(createInput()) as PdfLayout;
    const text = visibleText(layout).join("\n");

    expect(text).toContain(invoiceFixture.issuer.legalName);
    expect(text).toContain(invoiceFixture.issuer.taxId);
    expect(text).toContain(invoiceFixture.issuer.addressLines.join("\n"));
    expect(text).toContain(invoiceFixture.client.legalName);
    expect(text).toContain(invoiceFixture.client.taxId);
    expect(text).toContain(invoiceFixture.client.addressLines.join("\n"));
    expect(text).toContain(invoiceFixture.fullNumber);
    expect(text).toContain("30/07/2026");
    expect(text).toContain("29/08/2026");
  });

  it("never prints the client's email, even when the snapshot keeps it", () => {
    const layout = buildDocumentPdfLayout(createInput()) as PdfLayout;
    const text = visibleText(layout).join("\n");

    expect(text).not.toContain(invoiceFixture.client.email);
    expect(text).toContain(invoiceFixture.issuer.email);
  });

  it.each([null, "", "   \n  "])(
    "omits the notes block entirely when notes are %j",
    (notes) => {
      const layout = buildDocumentPdfLayout({
        ...createInput(),
        notes,
      }) as PdfLayout;
      const text = visibleText(layout).join("\n");

      expect(layout.pages.flatMap(roles)).not.toContain("notes");
      expect(text).not.toContain("Sin notas");
      expect(text).not.toMatch(/^Notas$/m);
    },
  );

  it("prints non-empty notes trimmed under their heading", () => {
    const layout = buildDocumentPdfLayout({
      ...createInput(),
      notes: "  Pago por transferencia a 30 días.  ",
    }) as PdfLayout;
    const notes = layout.pages
      .flatMap((page) => page.elements)
      .find((element) => element.role === "notes");

    expect(notes).toMatchObject({
      kind: "text",
      text: "Observaciones\nPago por transferencia a 30 días.",
    });
  });

  it("paginates every line exactly once and repeats the Spanish table header", () => {
    const layout = buildDocumentPdfLayout(createInput()) as PdfLayout;
    const tables = lineTables(layout);
    const positions = tables.flatMap((table) =>
      table.rows.map((row) => row.position),
    );

    expect(layout.pages.length).toBeGreaterThan(1);
    expect(tables).toHaveLength(layout.pages.length);
    expect(
      tables.every(
        (table) =>
          JSON.stringify(table.headers) ===
          JSON.stringify(approvedLayout.tableHeaders),
      ),
    ).toBe(true);
    expect(positions).toEqual(
      Array.from({ length: invoiceFixture.linePattern.count }, (_, index) => {
        return index + 1;
      }),
    );
    expect(new Set(positions).size).toBe(invoiceFixture.linePattern.count);
  });

  it("places the tax breakdown, retention and exact totals on the last page", () => {
    const layout = buildDocumentPdfLayout(createInput()) as PdfLayout;
    const lastPage = layout.pages.at(-1);

    expect(lastPage).toBeDefined();
    const text = visibleText({
      ...layout,
      pages: lastPage ? [lastPage] : [],
    }).join("\n");

    expect(text).toContain("Base imponible");
    expect(text).toContain("3.600,00 €");
    expect(text).toContain("IVA 21 %");
    expect(text).toContain("504,00 €");
    expect(text).toContain("IVA 10 %");
    expect(text).toContain("120,00 €");
    expect(text).toContain("Retención IRPF (15 %)");
    expect(text).toContain("-540,00 €");
    expect(text).toContain("Total");
    expect(text).toContain("3.684,00 €");
  });

  it("matches the approved semantic visual snapshot and Spanish labels", () => {
    const layout = buildDocumentPdfLayout(createInput()) as PdfLayout;
    const firstPage = layout.pages[0];
    const lastPage = layout.pages.at(-1);
    const text = visibleText(layout).join("\n");

    expect(layout.pageSize).toEqual(approvedLayout.pageSize);
    expect(layout.margins).toEqual(approvedLayout.margins);
    expect(layout.theme).toEqual(approvedLayout.theme);
    expect(firstPage).toBeDefined();
    expect(lastPage).toBeDefined();
    expect(
      firstPage ? selectedRoles(firstPage, approvedLayout.firstPageRoles) : [],
    ).toEqual(approvedLayout.firstPageRoles);
    expect(
      lastPage ? selectedRoles(lastPage, approvedLayout.lastPageRoles) : [],
    ).toEqual(approvedLayout.lastPageRoles);

    for (const page of layout.pages.slice(1)) {
      expect(
        selectedRoles(page, approvedLayout.continuationRequiredRoles),
      ).toEqual(approvedLayout.continuationRequiredRoles);
    }

    for (const label of approvedLayout.spanishLabels) {
      expect(text).toContain(label);
    }

    layout.pages.forEach((page, index) => {
      expect(visibleText({ ...layout, pages: [page] }).join("\n")).toContain(
        `Página ${index + 1} de ${layout.pages.length}`,
      );
    });
  });

  it("renders a valid A4 pdf-lib document with the planned page count", async () => {
    const input = createInput();
    const layout = buildDocumentPdfLayout(input) as PdfLayout;
    const bytes = await renderDocumentPdf(input);
    const { PDFDocument } = await import("pdf-lib");
    const pdf = await PDFDocument.load(bytes, { updateMetadata: false });

    expect(pdf.getPageCount()).toBe(layout.pages.length);
    expect(pdf.getTitle()).toBe(`Factura ${invoiceFixture.fullNumber}`);
    expect(pdf.getProducer()).toBe("FACTUM");

    for (const page of pdf.getPages()) {
      expect(page.getWidth()).toBeCloseTo(approvedLayout.pageSize.width, 1);
      expect(page.getHeight()).toBeCloseTo(approvedLayout.pageSize.height, 1);
    }
  });

  it("renders byte-identical output for the exact same input, regardless of when it runs", async () => {
    const input = createInput();
    const first = await renderDocumentPdf(input);
    await new Promise((resolve) => setTimeout(resolve, 1_100));
    const second = await renderDocumentPdf(input);

    expect(second).toEqual(first);
  });
});

describe("proforma PDF notice", () => {
  function createProformaInput(): DocumentPdfInput {
    const { linePattern: _, ...document } = invoiceFixture;
    return {
      ...document,
      documentType: "proforma",
      fullNumber: "PRO-2026-0001",
      currency: "EUR",
      lines: [
        {
          position: 1,
          description: "Servicio de consultoría",
          quantity: "1.000",
          unitPriceCents: 10_000,
          taxRate: "21.00",
          lineSubtotalCents: 10_000,
          lineTaxCents: 2_100,
          lineTotalCents: 12_100,
        },
      ],
    };
  }

  it("titles the document Proforma and states it has no fiscal validity", () => {
    const layout = buildDocumentPdfLayout(createProformaInput()) as PdfLayout;
    const text = visibleText(layout).join("\n");

    expect(text).toContain("Proforma");
    expect(text).toContain("Documento sin validez fiscal de factura.");
  });

  it("renders a proforma for a client without tax id or address", async () => {
    const input = createProformaInput();
    const clientName = "Cliente sin datos fiscales";
    const proforma = {
      ...input,
      client: { legalName: clientName, taxId: null, addressLines: [] },
    };

    const text = visibleText(
      buildDocumentPdfLayout(proforma) as PdfLayout,
    ).join("\n");
    expect(text).toContain(clientName);
    expect(text).not.toContain("NIF: null");
    expect(text.split("\n").filter((line) => line.startsWith("NIF:"))).toEqual([
      `NIF: ${input.issuer.taxId}`,
    ]);
    expect((await renderDocumentPdf(proforma)).byteLength).toBeGreaterThan(0);
  });

  it("titles the pdf-lib document with the proforma prefix", async () => {
    const input = createProformaInput();
    const bytes = await renderDocumentPdf(input);
    const { PDFDocument } = await import("pdf-lib");
    const pdf = await PDFDocument.load(bytes, { updateMetadata: false });

    expect(pdf.getTitle()).toBe(`Proforma ${input.fullNumber}`);
  });
});

describe("receipt PDF layout", () => {
  function createReceiptInput(): DocumentPdfInput {
    return {
      documentType: "receipt",
      fullNumber: "REC-2026-0001",
      issueDate: "2026-09-20",
      currency: "EUR",
      issuer: invoiceFixture.issuer,
      client: invoiceFixture.client,
      lines: [],
      subtotalCents: 0,
      taxBreakdown: [],
      retentionRate: "0.00",
      retentionCents: 0,
      totalCents: 5_000,
      notes: null,
      receipt: {
        sourceInvoiceFullNumber: "2026-0001",
        paymentDate: "2026-09-20",
      },
    };
  }

  it("lays out a single page with payment details and no fiscal lines", () => {
    const layout = buildDocumentPdfLayout(createReceiptInput()) as PdfLayout;
    const text = visibleText(layout).join("\n");

    expect(layout.pages).toHaveLength(1);
    expect(lineTables(layout)).toHaveLength(0);
    expect(text).toContain("Recibo");
    expect(text).toContain(invoiceFixture.issuer.legalName);
    expect(text).toContain(invoiceFixture.client.legalName);
    expect(text).toContain("Factura relacionada");
    expect(text).toContain("2026-0001");
    expect(text).toContain("Fecha de pago");
    expect(text).toContain("20/09/2026");
    expect(text).toMatch(/Importe cobrado\s+50,00\s*€/);
    expect(text).not.toContain("Base imponible");
    expect(text).not.toContain("Retención");
  });

  it("throws when the source payment details are missing", () => {
    const input = createReceiptInput();
    input.receipt = undefined;

    expect(() => buildDocumentPdfLayout(input)).toThrow();
  });

  it("renders a single-page pdf-lib document titled with the receipt prefix", async () => {
    const input = createReceiptInput();
    const bytes = await renderDocumentPdf(input);
    const { PDFDocument } = await import("pdf-lib");
    const pdf = await PDFDocument.load(bytes, { updateMetadata: false });

    expect(pdf.getPageCount()).toBe(1);
    expect(pdf.getTitle()).toBe(`Recibo ${input.fullNumber}`);
  });
});

describe("professional document design (US6)", () => {
  it.each([
    { width: 600, height: 200, label: "wide" },
    { width: 2_000, height: 20, label: "extreme wide" },
    { width: 50, height: 900, label: "extreme tall" },
  ])(
    "scales the issuer logo into its box keeping the $label ratio",
    ({ width, height }) => {
      const input = createInput();
      const layout = buildDocumentPdfLayout({
        ...input,
        issuer: { ...input.issuer, logo: { width, height } },
      }) as PdfLayout;
      const logo = elementByRole(layout, "issuer_logo") as PdfImageElement;

      expect(logo.kind).toBe("image");
      expect(logo.width).toBeLessThanOrEqual(150);
      expect(logo.height).toBeLessThanOrEqual(48);
      expect(logo.width / logo.height).toBeCloseTo(width / height, 5);
      expect(logo.width === 150 || Math.abs(logo.height - 48) < 1e-9).toBe(
        true,
      );
      expect(elementByRole(layout, "brand")).toBeUndefined();
    },
  );

  it("places the client logo next to the client data", () => {
    const input = createInput();
    const layout = buildDocumentPdfLayout({
      ...input,
      client: { ...input.client, logo: { width: 300, height: 300 } },
    }) as PdfLayout;
    const logo = elementByRole(layout, "client_logo") as PdfImageElement;
    const heading = elementByRole(layout, "client_heading") as PdfTextElement;

    expect(logo).toMatchObject({ kind: "image", width: 36, height: 36 });
    expect(logo.x).toBe(heading.x);
    expect(logo.y).toBeGreaterThan(heading.y);
  });

  it("prints the unit next to each quantity and the tax by name", () => {
    const input = createInput();
    const [first, second, ...rest] = input.lines;
    const layout = buildDocumentPdfLayout({
      ...input,
      lines: [
        { ...(first as PdfDocumentLine), unit: "hora", taxName: "IGIC" },
        { ...(second as PdfDocumentLine), unit: null },
        ...rest,
      ],
    }) as PdfLayout;
    const [table] = lineTables(layout);

    expect(table?.headers).toEqual([
      "Concepto",
      "Cantidad",
      "Precio unitario",
      "Impuesto",
      "Total",
    ]);
    expect(table?.rows[0]?.cells[1]).toBe("1 hora");
    expect(table?.rows[0]?.cells[3]).toBe("IGIC 21 %");
    expect(table?.rows[1]?.cells[1]).toBe("1");
  });

  it("adds a payment block with due date, amount and bank details", () => {
    const layout = buildDocumentPdfLayout({
      ...createInput(),
      payment: {
        kind: "bank_account",
        label: "Cuenta principal",
        holder: "Estudio Relámpago, S.L.",
        iban: "ES9121000418450200051332",
        bic: "CAIXESBB",
      },
    }) as PdfLayout;
    const payment = elementByRole(layout, "payment") as PdfTextElement;

    expect(payment.text.split("\n")).toEqual([
      "Pago",
      `Importe: ${formatEurForTest(invoiceFixture.totalCents)}`,
      "Vencimiento: 29/08/2026",
      "Cuenta principal",
      "Titular: Estudio Relámpago, S.L.",
      "IBAN: ES91 2100 0418 4502 0005 1332",
      "BIC: CAIXESBB",
    ]);
  });

  it.each([
    [{ kind: "bizum", label: "Bizum", phone: "600123456" }, "Bizum: 600123456"],
    [
      {
        kind: "paypal",
        label: "PayPal",
        email_or_url: "pagos@estudio.example",
      },
      "PayPal: pagos@estudio.example",
    ],
    [
      { kind: "other", label: "Otro", instructions: "Pago en la tienda" },
      "Pago en la tienda",
    ],
    [{ kind: "cash", label: "Efectivo" }, "Efectivo"],
  ])("renders the %o payment variant", (payment, expected) => {
    const layout = buildDocumentPdfLayout({
      ...createInput(),
      payment,
    }) as PdfLayout;
    const block = elementByRole(layout, "payment") as PdfTextElement;
    expect(block.text).toContain(expected);
  });

  it("shows amount and due date even without a collection method, and no block for proformas", () => {
    const invoice = buildDocumentPdfLayout({
      ...createInput(),
      payment: null,
    }) as PdfLayout;
    expect((elementByRole(invoice, "payment") as PdfTextElement).text).toMatch(
      /^Pago\nImporte: /,
    );
    const proforma = buildDocumentPdfLayout({
      ...createInput(),
      documentType: "proforma",
    }) as PdfLayout;
    expect(elementByRole(proforma, "payment")).toBeUndefined();
  });

  it("renders a PDF with embedded PNG logos", async () => {
    const input = createInput();
    const bytes = await renderDocumentPdf(input, {
      issuerLogo: { bytes: TINY_PNG, format: "png" },
      clientLogo: { bytes: TINY_PNG, format: "png" },
    });
    expect(bytes.byteLength).toBeGreaterThan(1_000);
  });
});

function formatEurForTest(cents: number): string {
  return formatEur(createCents(cents));
}

// 1×1 transparent PNG.
const TINY_PNG = Uint8Array.from(
  atob(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  ),
  (character) => character.charCodeAt(0),
);

describe("brand redesign keeps the PDF content (SC-009)", () => {
  const inputs = parityInputs();

  it.each(Object.keys(approvedContent))(
    "%s keeps every field and legal text it printed before",
    (type) => {
      const input = inputs[type];
      expect(input).toBeDefined();
      const layout = buildDocumentPdfLayout(
        input as DocumentPdfInput,
      ) as PdfLayout;
      const text = visibleText(layout)
        .flatMap((entry) => entry.split("\n"))
        .map((entry) => entry.trim());
      for (const expected of approvedContent[
        type as keyof typeof approvedContent
      ]) {
        expect(text, `${type}: ${expected}`).toContain(expected);
      }
    },
  );

  it.each(Object.keys(approvedContent))(
    "%s renders with the brand fonts and stays byte-identical",
    async (type) => {
      const input = inputs[type] as DocumentPdfInput;
      const first = await renderDocumentPdf(input);
      const second = await renderDocumentPdf(input);
      expect(Buffer.from(first).equals(Buffer.from(second))).toBe(true);
      const pdf = await PDFDocument.load(first);
      expect(pdf.getPageCount()).toBeGreaterThan(0);
    },
  );

  it("never prints the old product name", () => {
    for (const input of Object.values(inputs)) {
      const text = visibleText(buildDocumentPdfLayout(input) as PdfLayout);
      expect(text.join("\n")).not.toMatch(/invoice\s*flash/i);
    }
  });
});

describe("payment and notes never leave the page", () => {
  /** Boxes end 10pt below their last line and must clear the page number. */
  const LOWEST_BOX_EDGE = 40;
  const RATES = ["21.00", "10.00", "4.00", "7.50", "5.00", "2.00", "1.00", "0"];

  function longInput(options: {
    lines: number;
    rates: number;
    notes: string | null;
    documentType?: "invoice" | "proforma";
    instructions?: string;
  }): DocumentPdfInput {
    const base = parityInputs().invoice as DocumentPdfInput;
    const [line] = base.lines;
    return {
      ...base,
      documentType: options.documentType ?? "invoice",
      lines: Array.from({ length: options.lines }, (_, index) => ({
        ...(line as DocumentPdfInput["lines"][number]),
        position: index + 1,
        taxRate: RATES[index % options.rates] as string,
      })),
      taxBreakdown: RATES.slice(0, Math.min(options.rates, options.lines)).map(
        (rate) => ({ name: "IVA", rate, baseCents: 1_000, taxCents: 100 }),
      ),
      notes: options.notes,
      ...(options.instructions
        ? {
            payment: {
              kind: "other" as const,
              label: "Otro",
              instructions: options.instructions,
            },
          }
        : {}),
    };
  }

  function words(count: number): string[] {
    return Array.from({ length: count }, (_, index) => `palabra${index}`);
  }

  function boxes(layout: PdfLayout, role: string): PdfTextElement[] {
    return layout.pages
      .flatMap((page) => page.elements)
      .filter(
        (element): element is PdfTextElement =>
          element.kind === "text" && element.role === role,
      );
  }

  /** Box text without each box's own heading line. */
  function bodyWords(elements: PdfTextElement[]): string[] {
    return elements.flatMap((element) =>
      element.text.split("\n").slice(1).join(" ").split(/\s+/).filter(Boolean),
    );
  }

  function expectInsidePages(layout: PdfLayout): void {
    for (const page of layout.pages) {
      const totals = page.elements.find((entry) => entry.role === "totals");
      const columns = new Set<number>();
      for (const element of page.elements) {
        if (
          element.kind !== "text" ||
          (element.role !== "payment" && element.role !== "notes")
        ) {
          continue;
        }
        const bottom = element.y - (element.text.split("\n").length - 1) * 13;
        expect(bottom - 10).toBeGreaterThanOrEqual(LOWEST_BOX_EDGE);
        // The box starts 14pt above its first line; the total bar ends 43pt
        // below the first totals line.
        expect(element.y + 14).toBeLessThanOrEqual(
          totals ? totals.y - 43 : 770,
        );
        expect(columns.has(element.x)).toBe(false);
        columns.add(element.x);
      }
    }
  }

  const cases = [1, 2, 6, 8, 9, 12, 13, 26, 40].flatMap((lines) =>
    [1, 3, 8].flatMap((rates) =>
      [0, 40, 200, 600].map((count) => ({ lines, rates, count })),
    ),
  );

  it.each(cases)(
    "$lines lines, $rates tax rates and $count words of notes",
    ({ lines, rates, count }) => {
      for (const documentType of ["invoice", "proforma"] as const) {
        const expected = words(count);
        const layout = buildDocumentPdfLayout(
          longInput({
            lines,
            rates,
            documentType,
            notes: expected.join(" ") || null,
          }),
        ) as PdfLayout;

        expectInsidePages(layout);
        expect(bodyWords(boxes(layout, "notes"))).toEqual(expected);
        expect(boxes(layout, "payment")).toHaveLength(
          documentType === "invoice" ? 1 : 0,
        );
        layout.pages.forEach((page, index) => {
          expect(
            visibleText({ ...layout, pages: [page] }).join("\n"),
          ).toContain(`Página ${index + 1} de ${layout.pages.length}`);
        });
      }
    },
  );

  it("keeps short notes on one page, where they always were", () => {
    const layout = buildDocumentPdfLayout(
      longInput({ lines: 2, rates: 1, notes: "Gracias por su confianza." }),
    ) as PdfLayout;

    expect(layout.pages).toHaveLength(1);
    expect(boxes(layout, "notes")[0]?.y).toBe(200);
    expect(boxes(layout, "payment")[0]?.y).toBe(200);
  });

  it("uses the free space above before adding a page", () => {
    const layout = buildDocumentPdfLayout(
      longInput({ lines: 1, rates: 1, notes: words(80).join(" ") }),
    ) as PdfLayout;

    expect(layout.pages).toHaveLength(1);
    expect(boxes(layout, "notes")[0]?.y).toBeGreaterThan(200);
  });

  it("labels the notes that continue on another page", () => {
    const headings = boxes(
      buildDocumentPdfLayout(
        longInput({ lines: 8, rates: 1, notes: words(200).join(" ") }),
      ) as PdfLayout,
      "notes",
    ).map((element) => element.text.split("\n")[0]);

    expect(headings[0]).toBe("Observaciones");
    expect(headings.length).toBeGreaterThan(1);
    expect(new Set(headings.slice(1))).toEqual(
      new Set(["Observaciones (continuación)"]),
    );
  });

  it("keeps very long payment instructions and multi-line notes", () => {
    const instructions = words(700);
    const notes = words(300);
    const layout = buildDocumentPdfLayout(
      longInput({
        lines: 8,
        rates: 8,
        notes: notes.join("\n"),
        instructions: instructions.join(" "),
      }),
    ) as PdfLayout;

    expectInsidePages(layout);
    expect(bodyWords(boxes(layout, "notes"))).toEqual(notes);
    expect(bodyWords(boxes(layout, "payment")).slice(-700)).toEqual(
      instructions,
    );
  });

  it("breaks words wider than the box instead of losing their end", () => {
    const url = `https://example.test/${"a1b2c3".repeat(40)}`;
    const layout = buildDocumentPdfLayout(
      longInput({ lines: 1, rates: 1, notes: `Contrato: ${url}` }),
    ) as PdfLayout;
    const [notes] = boxes(layout, "notes");

    const printed = notes?.text.split("\n") ?? [];
    expect(Math.max(...printed.map((line) => line.length))).toBeLessThanOrEqual(
      52,
    );
    expect(printed.join("")).toContain(url);
  });

  it("renders every planned page", async () => {
    const input = longInput({
      lines: 8,
      rates: 8,
      notes: words(500).join(" "),
    });
    const pdf = await PDFDocument.load(await renderDocumentPdf(input));

    expect(pdf.getPageCount()).toBe(buildDocumentPdfLayout(input).pages.length);
  });
});
