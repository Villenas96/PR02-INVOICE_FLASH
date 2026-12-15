"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useReadOnly } from "@/components/access/read-only";
import type { LinkedDocument } from "@/components/documents/document-actions";
import { DocumentActions } from "@/components/documents/document-actions";
import { DeleteDraftButton } from "@/components/documents/draft-actions";
import { IssueAction } from "@/components/documents/editor/issue-action";
import {
  type DocumentPayment,
  PaymentsPanel,
} from "@/components/documents/payments-panel";
import { PdfDownload } from "@/components/documents/pdf-download";
import { RemindersPanel } from "@/components/documents/reminders-panel";
import { SharePanel } from "@/components/documents/share-panel";
import {
  type CompanyPlanData,
  companyHasFeature,
  usageForType,
} from "@/components/plan/types";
import { useMutation } from "@/components/ui/async-action";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { apiRequest } from "@/lib/api/client";
import { documentTypeLabel } from "@/lib/documents/labels";
import { createCents, formatEur } from "@/lib/money";
import type { DocumentType } from "@/lib/plan";

type DocumentStatus = "draft" | "issued" | "voided";
type PdfStatus = "failed" | "pending" | "ready";

interface TaxEntry {
  name?: string;
  rate: string;
  baseCents: number;
  taxCents: number;
}

interface DocumentLine {
  id: string;
  position: number;
  description: string;
  quantity: string;
  unit_price_cents: number;
  tax_rate: string;
  discount_pct: string;
  line_subtotal_cents: number;
  line_tax_cents: number;
  line_total_cents: number;
}

interface DocumentEvent {
  id: string;
  actor: string;
  event: string;
  payload: unknown;
  created_at: string;
}

interface IssuerSnapshot {
  legalName: string;
  taxId: string;
  address: string;
  email: string;
  phone: string | null;
  logoKey: string | null;
}

interface ClientSnapshot {
  name: string;
  taxId: string | null;
  address: string | null;
  email: string | null;
  phone: string | null;
}

interface DocumentDetailData {
  id: string;
  doc_type: DocumentType;
  valid_until: string | null;
  reminders_enabled: boolean;
  reminder_warning: string | null;
  quote_decision: "accepted" | "rejected" | null;
  derived_state: string | null;
  document_links?: { from: LinkedDocument[]; to: LinkedDocument[] };
  status: DocumentStatus;
  full_number: string | null;
  client_id: string | null;
  issue_date: string;
  due_date: string | null;
  notes: string | null;
  subtotal_cents: number;
  tax_breakdown: TaxEntry[];
  retention_rate: string;
  retention_cents: number;
  total_cents: number;
  issuer_snapshot: IssuerSnapshot | null;
  client_snapshot: ClientSnapshot | null;
  client_display: { name: string; tax_id: string | null } | null;
  converted_to_id: string | null;
  invoice_id: string | null;
  pdf_status: PdfStatus | null;
  issued_at: string | null;
  voided_at: string | null;
  lines: DocumentLine[];
  events: DocumentEvent[];
  payments: DocumentPayment[];
  paid_cents: number;
  outstanding_cents: number;
  payment_status: "overdue" | "paid" | "partial" | "pending" | null;
}

interface CompanyCapabilityData
  extends Pick<CompanyPlanData, "usage" | "features"> {
  is_ready_to_issue: boolean;
}

const DERIVED_STATE_LABELS: Record<string, string> = {
  pending: "Pendiente",
  accepted: "Aceptado",
  rejected: "Rechazado",
  converted: "Convertido",
  expired: "Caducado",
  invoiced: "Facturado",
};

const eventLabels: Record<string, string> = {
  created: "Borrador creado",
  updated: "Borrador actualizado",
  issued: "Documento emitido",
  voided: "Documento anulado",
  pdf_generated: "PDF generado",
  pdf_failed: "Falló la generación del PDF",
  payment_added: "Pago registrado",
  payment_updated: "Pago actualizado",
  payment_deleted: "Pago eliminado",
  reminder_sent: "Recordatorio de pago enviado",
  reminder_skipped: "Recordatorio de pago omitido",
  recurring_generated: "Generado por una recurrencia",
  quote_accepted: "Presupuesto aceptado",
  quote_rejected: "Presupuesto rechazado",
  linked: "Vinculado a otro documento",
  link_released: "Vínculo liberado al anular la factura",
};

function formattedDate(date: string): string {
  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year}`;
}

function formattedDateTime(date: string): string {
  return new Intl.DateTimeFormat("es-ES", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Madrid",
  }).format(new Date(date));
}

function statusBadge(status: DocumentStatus) {
  if (status === "voided") {
    return <Badge variant="danger">Anulada</Badge>;
  }
  return status === "issued" ? (
    <Badge variant="outline">Emitida</Badge>
  ) : (
    <Badge variant="neutral">Borrador</Badge>
  );
}

function VoidAction({
  documentId,
  onVoided,
}: {
  documentId: string;
  onVoided: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const action = useMutation<unknown>();

  async function handleVoid() {
    const result = await action.run(() =>
      apiRequest<unknown>(`/api/v1/documents/${documentId}/void`, {
        method: "POST",
      }),
    );
    if (result !== undefined) {
      setOpen(false);
      await onVoided();
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="destructive">
          Anular factura
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>¿Anular esta factura?</DialogTitle>
          <DialogDescription>
            La factura conservará su número y contenido. La anulación quedará
            registrada y no se puede deshacer.
          </DialogDescription>
        </DialogHeader>
        {action.error ? (
          <p role="alert" className="text-sm text-destructive">
            {action.error}
          </p>
        ) : null}
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Cancelar
            </Button>
          </DialogClose>
          <Button
            type="button"
            variant="destructive"
            disabled={action.isLoading}
            onClick={handleVoid}
          >
            {action.isLoading ? "Anulando…" : "Confirmar anulación"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function DocumentDetail({ documentId }: { documentId: string }) {
  const readOnly = useReadOnly();
  const [document, setDocument] = useState<DocumentDetailData>();
  const [company, setCompany] = useState<CompanyCapabilityData>();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>();

  const loadDocument = useCallback(async () => {
    setError(undefined);
    try {
      const [detail, companyCapabilities] = await Promise.all([
        apiRequest<DocumentDetailData>(`/api/v1/documents/${documentId}`, {
          cache: "no-store",
        }),
        apiRequest<CompanyCapabilityData>("/api/v1/company", {
          cache: "no-store",
        }),
      ]);
      setDocument(detail);
      setCompany(companyCapabilities);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "No se ha podido cargar el documento.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [documentId]);

  useEffect(() => {
    void loadDocument();
  }, [loadDocument]);

  if (isLoading) {
    return (
      <output className="block h-96 animate-pulse rounded-xl border bg-muted/50">
        <span className="sr-only">Cargando documento…</span>
      </output>
    );
  }
  if (!document) {
    return (
      <div className="rounded-xl border border-[#F3C4BD] bg-[#FBE3E0] p-6">
        <p role="alert" className="text-sm text-destructive">
          {error ?? "No se ha podido cargar el documento."}
        </p>
        <Button
          type="button"
          variant="outline"
          className="mt-4"
          onClick={loadDocument}
        >
          Reintentar
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-5 rounded-2xl border bg-card p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            {statusBadge(document.status)}
            <span className="text-xs font-extrabold tracking-[0.12em] text-brand-ink uppercase">
              {documentTypeLabel(document.doc_type)}
            </span>
            {document.derived_state ? (
              <Badge variant="outline">
                {DERIVED_STATE_LABELS[document.derived_state] ??
                  document.derived_state}
              </Badge>
            ) : null}
          </div>
          <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
            {document.full_number ?? "Borrador sin número"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Emisión {formattedDate(document.issue_date)}
            {document.due_date
              ? ` · vencimiento ${formattedDate(document.due_date)}`
              : ""}
            {document.valid_until
              ? ` · válido hasta ${formattedDate(document.valid_until)}`
              : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-start gap-2">
          {document.status === "draft" && !readOnly ? (
            <>
              <Button asChild variant="outline">
                <Link href={`/documents/${document.id}/edit`}>Editar</Link>
              </Button>
              <DeleteDraftButton documentId={document.id} />
            </>
          ) : document.status === "draft" ? null : (
            <Button asChild variant="outline">
              <Link href={`/documents/${document.id}/print`} target="_blank">
                Imprimir
              </Link>
            </Button>
          )}
          {document.status === "draft" && company && !readOnly ? (
            <IssueAction
              documentId={document.id}
              documentType={
                document.doc_type === "receipt" ? "invoice" : document.doc_type
              }
              isCompanyReady={company.is_ready_to_issue}
              issuedDocuments={usageForType(company, document.doc_type).used}
              documentLimit={usageForType(company, document.doc_type).limit}
              onIssued={loadDocument}
            />
          ) : null}
          {document.status === "issued" ? (
            <>
              {document.pdf_status ? (
                <PdfDownload
                  documentId={document.id}
                  fullNumber={document.full_number ?? document.id}
                  pdfStatus={document.pdf_status}
                />
              ) : null}
              {readOnly ? null : (
                <VoidAction documentId={document.id} onVoided={loadDocument} />
              )}
            </>
          ) : null}
          {document.status === "voided" && document.pdf_status ? (
            <PdfDownload
              documentId={document.id}
              fullNumber={document.full_number ?? document.id}
              pdfStatus={document.pdf_status}
            />
          ) : null}
        </div>
      </section>

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {document.issuer_snapshot && document.client_snapshot ? (
        <section className="grid gap-6 rounded-2xl border bg-card p-5 sm:grid-cols-2 sm:p-6">
          <div>
            <h2 className="text-lg font-black">Emisor al emitir</h2>
            <address className="mt-3 space-y-1 text-sm not-italic text-muted-foreground">
              <p className="font-extrabold text-foreground">
                {document.issuer_snapshot.legalName}
              </p>
              <p>{document.issuer_snapshot.taxId}</p>
              <p>{document.issuer_snapshot.address}</p>
              <p>{document.issuer_snapshot.email}</p>
            </address>
          </div>
          <div>
            <h2 className="text-lg font-black">Cliente al emitir</h2>
            <address className="mt-3 space-y-1 text-sm not-italic text-muted-foreground">
              <p className="font-extrabold text-foreground">
                {document.client_id ? (
                  <Link
                    className="font-bold text-brand-ink underline-offset-4 hover:underline"
                    href={`/clients/${document.client_id}`}
                  >
                    {document.client_snapshot.name}
                  </Link>
                ) : (
                  document.client_snapshot.name
                )}
              </p>
              <p>{document.client_snapshot.taxId ?? "Sin NIF"}</p>
              <p>{document.client_snapshot.address ?? "Sin dirección"}</p>
              <p>{document.client_snapshot.email ?? "Sin correo"}</p>
            </address>
          </div>
          <p className="text-xs text-muted-foreground sm:col-span-2">
            Esta instantánea es inmutable aunque cambien después los datos de
            empresa o cliente.
          </p>
        </section>
      ) : document.client_id && document.client_display ? (
        <section className="rounded-2xl border bg-card p-5 text-sm">
          <h2 className="text-lg font-black">Cliente</h2>
          <p className="mt-2">
            <Link
              className="font-extrabold text-brand-ink underline-offset-4 hover:underline"
              href={`/clients/${document.client_id}`}
            >
              {document.client_display.name}
            </Link>
          </p>
          <p className="text-muted-foreground">
            {document.client_display.tax_id
              ? `NIF ${document.client_display.tax_id}`
              : "Sin NIF"}
          </p>
        </section>
      ) : null}

      {document.doc_type === "receipt" ? (
        <section className="rounded-2xl border bg-card p-5">
          <h2 className="text-lg font-black">Recibo</h2>
          <p className="mt-3 text-sm">
            Importe cobrado{" "}
            <span className="font-extrabold">
              {formatEur(createCents(document.total_cents))}
            </span>
          </p>
          {document.invoice_id ? (
            <p className="mt-1 text-sm text-muted-foreground">
              Factura relacionada:{" "}
              <Link
                className="font-bold text-brand-ink underline-offset-4 hover:underline"
                href={`/documents/${document.invoice_id}`}
              >
                Ver factura
              </Link>
            </p>
          ) : null}
        </section>
      ) : (
        <section className="rounded-2xl border bg-card">
          <div className="p-5 pb-2">
            <h2 className="text-lg font-black">Conceptos</h2>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Descripción</TableHead>
                <TableHead>Cantidad</TableHead>
                <TableHead className="text-right">Precio</TableHead>
                <TableHead className="text-right">IVA</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {document.lines.map((line) => (
                <TableRow key={line.id}>
                  <TableCell className="max-w-sm whitespace-normal">
                    {line.description}
                  </TableCell>
                  <TableCell>
                    {Number(line.quantity).toLocaleString("es-ES")}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatEur(createCents(line.unit_price_cents))}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {Number(line.tax_rate).toLocaleString("es-ES")} %
                  </TableCell>
                  <TableCell className="text-right font-extrabold tabular-nums">
                    {formatEur(createCents(line.line_total_cents))}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="ml-auto w-full max-w-sm space-y-3 border-t p-5 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">Base imponible</span>
              <span>{formatEur(createCents(document.subtotal_cents))}</span>
            </div>
            {document.tax_breakdown.map((tax) => (
              <div
                key={`${tax.name ?? "IVA"}-${tax.rate}`}
                className="flex justify-between gap-4"
              >
                <span className="text-muted-foreground">
                  {tax.name ?? "IVA"} {Number(tax.rate).toLocaleString("es-ES")}{" "}
                  %
                </span>
                <span>{formatEur(createCents(tax.taxCents))}</span>
              </div>
            ))}
            {document.retention_cents > 0 ? (
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Retención</span>
                <span>-{formatEur(createCents(document.retention_cents))}</span>
              </div>
            ) : null}
            <div className="-mx-1 mt-2 flex items-baseline justify-between gap-4 rounded-xl bg-secondary px-4 py-3 text-secondary-foreground">
              <span className="text-xs font-extrabold tracking-[0.12em] text-brand-ink-on-dark uppercase">
                Total
              </span>
              <span className="text-2xl font-black tabular-nums">
                {formatEur(createCents(document.total_cents))}
              </span>
            </div>
          </div>
        </section>
      )}

      {document.doc_type === "invoice" && document.status === "issued" ? (
        <PaymentsPanel
          documentId={document.id}
          totalCents={document.total_cents}
          paidCents={document.paid_cents}
          outstandingCents={document.outstanding_cents}
          paymentStatus={document.payment_status}
          payments={document.payments}
          onChanged={loadDocument}
        />
      ) : null}

      {document.doc_type === "invoice" && document.status === "issued" ? (
        <RemindersPanel
          documentId={document.id}
          initialEnabled={document.reminders_enabled}
          warning={document.reminder_warning}
          onChanged={loadDocument}
        />
      ) : null}

      {company ? (
        <DocumentActions
          documentId={document.id}
          documentType={document.doc_type}
          status={document.status}
          derivedState={document.derived_state}
          linkedTargets={document.document_links?.to ?? []}
          onChanged={loadDocument}
          issuedDocuments={usageForType(company, "invoice").used}
          documentLimit={usageForType(company, "invoice").limit}
          payments={document.payments}
          canDownloadXlsx={
            document.status !== "draft" &&
            companyHasFeature(company, "document_xlsx")
          }
          readOnly={readOnly}
        />
      ) : null}

      {(document.status === "issued" || document.status === "voided") &&
      company &&
      !readOnly ? (
        <SharePanel
          documentId={document.id}
          canSendEmail={companyHasFeature(company, "email")}
        />
      ) : null}

      {(document.document_links?.from.length ?? 0) > 0 ? (
        <section
          aria-labelledby="document-origin-title"
          className="rounded-2xl border bg-card p-5"
        >
          <h2 id="document-origin-title" className="text-lg font-black">
            Documentos de origen
          </h2>
          <ul className="mt-2 space-y-1 text-sm">
            {document.document_links?.from.map((link) => (
              <li key={link.id}>
                <Link
                  className="underline underline-offset-4"
                  href={`/documents/${link.id}`}
                >
                  {documentTypeLabel(link.doc_type)}{" "}
                  {link.full_number ?? "borrador"}
                </Link>
                {link.kind === "invoiced" ? " · facturado aquí" : ""}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {document.notes ? (
        <section className="rounded-2xl border bg-card p-5">
          <h2 className="text-lg font-black">Notas</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
            {document.notes}
          </p>
        </section>
      ) : null}

      <section className="rounded-2xl border bg-card p-5">
        <h2 className="text-lg font-black">Historial</h2>
        {document.events.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Todavía no hay eventos.
          </p>
        ) : (
          <ol className="mt-4 space-y-4 border-l pl-5">
            {document.events.map((event) => (
              <li key={event.id} className="relative">
                <span className="absolute top-1.5 -left-[1.55rem] size-2 rounded-full bg-foreground" />
                <p className="text-sm font-medium">
                  {eventLabels[event.event] ?? event.event}
                </p>
                <time
                  className="text-xs text-muted-foreground"
                  dateTime={event.created_at}
                >
                  {formattedDateTime(event.created_at)}
                </time>
              </li>
            ))}
          </ol>
        )}
      </section>

      <Button asChild variant="ghost">
        <Link href="/documents">Volver a documentos</Link>
      </Button>
    </div>
  );
}
