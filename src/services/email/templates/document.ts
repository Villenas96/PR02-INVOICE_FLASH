import type { DocumentType } from "@/lib/plan";
import {
  paragraph,
  type RenderedEmail,
  renderEmailLayout,
} from "@/services/email/templates/layout";

export type DocumentEmailTemplate = RenderedEmail;

const TYPE_LABELS: Record<
  DocumentType,
  { noun: string; article: "la" | "el" }
> = {
  invoice: { noun: "factura", article: "la" },
  proforma: { noun: "proforma", article: "la" },
  receipt: { noun: "recibo", article: "el" },
  quote: { noun: "presupuesto", article: "el" },
  delivery_note: { noun: "albarán", article: "el" },
};

export function renderDocumentEmailTemplate(input: {
  documentType: DocumentType;
  fullNumber: string;
  totalFormatted: string;
  issuerLegalName: string;
  shareUrl: string;
  customMessage: string | null;
}): DocumentEmailTemplate {
  const { noun, article } = TYPE_LABELS[input.documentType];
  const introduction = `${input.issuerLegalName} te ha enviado ${article} ${noun} ${input.fullNumber} por ${input.totalFormatted}.`;
  const customBlock = input.customMessage ? `\n\n${input.customMessage}` : "";

  return {
    subject: `${input.issuerLegalName}: ${noun} ${input.fullNumber}`,
    text: `${introduction}${customBlock}\n\nVer documento: ${input.shareUrl}`,
    html: renderEmailLayout({
      senderName: input.issuerLegalName,
      eyebrow: noun,
      title: input.fullNumber,
      bodyHtml: [
        paragraph(introduction),
        ...(input.customMessage ? [paragraph(input.customMessage)] : []),
      ].join("\n        "),
      summary: [
        { label: "Número", value: input.fullNumber },
        { label: "Importe", value: input.totalFormatted, emphasis: true },
      ],
      action: { label: "Ver documento", url: input.shareUrl },
      footnote: `Para cualquier duda sobre este documento, responde a este correo y le llegará a ${input.issuerLegalName}.`,
    }),
  };
}
