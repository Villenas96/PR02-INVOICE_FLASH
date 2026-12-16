import type { DocumentPdfInput } from "@/services/pdf/template";
import invoiceFixture from "../fixtures/pdf/invoice-multipage.json";

/** One representative input per document type for the PDF content-parity check (SC-009). */
export function parityInputs(): Record<string, DocumentPdfInput> {
  const { linePattern: _, ...document } = invoiceFixture;
  const lines = [
    {
      position: 1,
      description: "Diseño de identidad visual",
      quantity: "1.000",
      unit: "proyecto",
      unitPriceCents: 150_000,
      taxName: "IVA",
      taxRate: "21.00",
      lineSubtotalCents: 150_000,
      lineTaxCents: 31_500,
      lineTotalCents: 181_500,
    },
    {
      position: 2,
      description: "Horas de consultoría",
      quantity: "12.500",
      unit: "h",
      unitPriceCents: 6_000,
      taxName: "IVA",
      taxRate: "21.00",
      lineSubtotalCents: 75_000,
      lineTaxCents: 15_750,
      lineTotalCents: 90_750,
    },
  ];
  const base = {
    ...document,
    currency: "EUR" as const,
    lines,
    subtotalCents: 225_000,
    taxBreakdown: [{ name: "IVA", rate: "21.00", taxCents: 47_250 }],
    retentionRate: "15.00",
    retentionCents: 33_750,
    totalCents: 238_500,
  };
  return {
    invoice: {
      ...base,
      documentType: "invoice",
      payment: {
        kind: "bank_account",
        label: "Transferencia bancaria",
        holder: "Estudio Relámpago, S.L.",
        iban: "ES9121000418450200051332",
        bic: "CAIXESBBXXX",
      },
    } as DocumentPdfInput,
    proforma: {
      ...base,
      documentType: "proforma",
      fullNumber: "PRO-2026-0001",
    } as DocumentPdfInput,
    quote: {
      ...base,
      documentType: "quote",
      fullNumber: "PRE-2026-0001",
      validUntil: "2026-09-30",
    } as DocumentPdfInput,
    delivery_note: {
      ...base,
      documentType: "delivery_note",
      fullNumber: "ALB-2026-0001",
    } as DocumentPdfInput,
    receipt: {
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
    },
  };
}
