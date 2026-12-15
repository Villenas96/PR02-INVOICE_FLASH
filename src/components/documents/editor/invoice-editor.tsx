"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import {
  ClientPicker,
  type SelectedClient,
} from "@/components/documents/editor/client-picker";
import {
  DocumentTypeSelector,
  type EditableDocumentType,
} from "@/components/documents/editor/document-type-selector";
import {
  createInitialEditorLine,
  emptyLine,
  InvoiceLines,
} from "@/components/documents/editor/invoice-lines";
import { usageForType } from "@/components/plan/types";
import { useMutation } from "@/components/ui/async-action";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiRequest, jsonRequest } from "@/lib/api/client";
import { calculateBilling } from "@/lib/billing";
import { addCalendarDays } from "@/lib/dates";
import { documentTypePlural } from "@/lib/documents/labels";
import { createCents, formatEur, parseEuroInput } from "@/lib/money";
import { mergeUnits } from "@/lib/units";
import type {
  CreatedDraft,
  EditableDraft,
  EditorCollectionMethod,
  EditorCompany,
  EditorLine,
  EditorSeries,
  EditorTaxRate,
  UnitsData,
} from "./types";

const METHOD_KIND_LABELS: Record<EditorCollectionMethod["kind"], string> = {
  bank_account: "Cuenta bancaria",
  bizum: "Bizum",
  paypal: "PayPal",
  cash: "Efectivo",
  other: "Otro",
};

function madridToday(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Europe/Madrid",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );
  return `${values.year}-${values.month}-${values.day}`;
}

function centsToEuroInput(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",");
}

function decimalToInput(value: string): string {
  return String(Number(value));
}

function editorLinesFromDraft(draft: EditableDraft): EditorLine[] {
  if (draft.lines.length === 0) {
    return [createInitialEditorLine()];
  }
  return draft.lines.map((line) => ({
    localId: line.id,
    description: line.description,
    quantity: decimalToInput(line.quantity),
    unitPrice: centsToEuroInput(line.unit_price_cents),
    taxRate: line.tax_rate,
    taxName: line.tax_name,
    taxRateId: line.tax_rate_id,
    unit: line.unit ?? "",
    catalogItemId: line.catalog_item_id,
    discountPercentage: decimalToInput(line.discount_pct),
  }));
}

function seriesLabel(series: EditorSeries): string {
  return `${series.prefix}…${series.is_default ? " (predeterminada)" : ""}`;
}

/**
 * Creates a new draft or, with `documentId`, edits an existing one. Saving a
 * new draft POSTs it; an existing draft is PATCHed in place.
 */
function hasDueDate(type: EditableDocumentType): boolean {
  return type === "invoice" || type === "proforma";
}

export function InvoiceEditor({
  documentId,
  initialType = "invoice",
}: {
  documentId?: string;
  initialType?: EditableDocumentType;
} = {}) {
  const router = useRouter();
  const [company, setCompany] = useState<EditorCompany>();
  const [taxRates, setTaxRates] = useState<EditorTaxRate[]>([]);
  const [units, setUnits] = useState<string[]>(() => mergeUnits([]));
  const [methods, setMethods] = useState<EditorCollectionMethod[]>([]);
  const [seriesOptions, setSeriesOptions] = useState<EditorSeries[]>([]);
  const [documentType, setDocumentType] =
    useState<EditableDocumentType>(initialType);
  const [client, setClient] = useState<SelectedClient | null>(null);
  const [seriesId, setSeriesId] = useState<string | null>(null);
  const [methodId, setMethodId] = useState<string | null | undefined>(
    undefined,
  );
  const [issueDate, setIssueDate] = useState(() => madridToday());
  const [dueDate, setDueDate] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<EditorLine[]>(() => [
    createInitialEditorLine(),
  ]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string>();
  const saveAction = useMutation<CreatedDraft>();

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    Promise.all([
      apiRequest<EditorCompany>("/api/v1/company", options),
      apiRequest<{ items: EditorTaxRate[] }>("/api/v1/tax-rates", options),
      apiRequest<UnitsData>("/api/v1/units", options),
      apiRequest<{ items: EditorCollectionMethod[] }>(
        "/api/v1/collection-methods?archived=false",
        options,
      ),
      documentId
        ? apiRequest<EditableDraft>(`/api/v1/documents/${documentId}`, options)
        : Promise.resolve(undefined),
    ])
      .then(([companyResult, taxResult, unitResult, methodResult, draft]) => {
        setCompany(companyResult);
        setTaxRates(taxResult.items);
        setUnits(mergeUnits(unitResult.custom.map((unit) => unit.name)));
        setMethods(methodResult.items);
        if (draft) {
          if (draft.status !== "draft") {
            setLoadError(
              "Solo puedes editar borradores. Los documentos emitidos no se modifican.",
            );
            setCompany(undefined);
            return;
          }
          if (draft.doc_type !== "receipt") {
            setDocumentType(draft.doc_type);
          }
          setValidUntil(draft.valid_until ?? "");
          setClient(
            draft.client_id && draft.client_display
              ? {
                  id: draft.client_id,
                  name: draft.client_display.name,
                  tax_id: draft.client_display.tax_id,
                }
              : null,
          );
          setSeriesId(draft.series_id);
          setMethodId(draft.collection_method_id);
          setIssueDate(draft.issue_date);
          setDueDate(draft.due_date ?? "");
          setNotes(draft.notes ?? "");
          setLines(editorLinesFromDraft(draft));
          return;
        }
        setMethodId(
          methodResult.items.find((method) => method.is_default)?.id ?? null,
        );
        setDueDate(
          (current) =>
            current ||
            addCalendarDays(madridToday(), companyResult.default_due_days),
        );
        setLines((current) =>
          current.map((line) =>
            line.taxRate ? line : emptyLine(taxResult.items),
          ),
        );
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setLoadError(
          error instanceof Error
            ? error.message
            : "No se ha podido preparar el editor.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, [documentId]);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest<{ items: EditorSeries[] }>(
      `/api/v1/series?doc_type=${documentType}&archived=false&limit=100`,
      { signal: controller.signal },
    )
      .then((page) => setSeriesOptions(page.items))
      .catch(() => setSeriesOptions([]));
    return () => controller.abort();
  }, [documentType]);

  const calculation = useMemo(() => {
    if (!company) {
      return undefined;
    }
    try {
      return calculateBilling({
        retentionRate: company.retention_rate,
        lines: lines.map((line) => ({
          quantity: line.quantity,
          unitPriceCents: parseEuroInput(line.unitPrice),
          taxRate: line.taxRate,
          taxName: line.taxName,
          discountPercentage: line.discountPercentage || "0",
        })),
      });
    } catch {
      return undefined;
    }
  }, [company, lines]);

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const saved = await saveAction.run(() =>
      apiRequest<CreatedDraft>(
        documentId ? `/api/v1/documents/${documentId}` : "/api/v1/documents",
        jsonRequest(documentId ? "PATCH" : "POST", {
          doc_type: documentType,
          client_id: client?.id ?? null,
          series_id: seriesId,
          ...(methodId === undefined ? {} : { collection_method_id: methodId }),
          issue_date: issueDate,
          // Quotes have a validity date; delivery notes are not due.
          due_date: hasDueDate(documentType) ? dueDate || null : null,
          valid_until: documentType === "quote" ? validUntil || null : null,
          notes: notes.trim() || null,
          lines: lines.map((line) => ({
            description: line.description.trim(),
            quantity: line.quantity,
            unit_price_cents: parseEuroInput(line.unitPrice),
            tax_rate: line.taxRate,
            tax_name: line.taxName,
            tax_rate_id: line.taxRateId,
            unit: line.unit.trim() || null,
            catalog_item_id: line.catalogItemId,
            discount_pct: line.discountPercentage || "0",
          })),
        }),
      ),
    );
    if (saved) {
      const created = saved.series_created;
      router.push(
        created
          ? `/documents/${saved.id}?series_created=${encodeURIComponent(created.prefix)}${created.renamed ? "&renamed=1" : ""}`
          : `/documents/${saved.id}`,
      );
    }
  }

  if (isLoading) {
    return (
      <output className="block h-96 animate-pulse rounded-xl border bg-muted/50">
        <span className="sr-only">Preparando editor…</span>
      </output>
    );
  }

  if (!company) {
    return (
      <div className="rounded-xl border border-[#F3C4BD] bg-[#FBE3E0] p-6">
        <p role="alert" className="text-sm text-destructive">
          {loadError ?? "No se ha podido preparar el editor."}
        </p>
      </div>
    );
  }

  const typeUsage = usageForType(company, documentType);
  const selectedSeries =
    seriesOptions.find((series) => series.id === seriesId) ??
    (seriesId === null
      ? (seriesOptions.find((series) => series.is_default) ?? null)
      : null);
  const selectedMethod =
    methods.find((method) => method.id === methodId) ?? null;

  return (
    <form className="space-y-6" onSubmit={handleSave}>
      {typeUsage.warning ? (
        <aside
          className="rounded-xl border border-[#F1D9A6] bg-[#FCEFD6] p-4 text-sm text-[#5C3B00]"
          aria-live="polite"
        >
          <p className="font-medium">
            {typeUsage.reached
              ? `Has alcanzado el límite mensual de ${documentTypePlural(documentType)}.`
              : `Has emitido ${typeUsage.used} de ${typeUsage.limit} ${documentTypePlural(documentType)} este mes.`}
          </p>
          <p className="mt-1">
            Puedes seguir creando y guardando borradores sin consumir cupo.
          </p>
        </aside>
      ) : null}
      <section className="rounded-2xl border bg-card p-5 sm:p-6">
        <div className="grid gap-5 lg:grid-cols-2">
          <DocumentTypeSelector
            value={documentType}
            onChange={(next) => {
              setDocumentType(next);
              setSeriesId(null);
            }}
          />
          <ClientPicker value={client} onChange={setClient} />
          <div className="space-y-2">
            <Label id="invoice-series-label">Serie</Label>
            <Combobox<EditorSeries>
              aria-labelledby="invoice-series-label"
              value={selectedSeries}
              onChange={(series) =>
                setSeriesId(series && !series.is_default ? series.id : null)
              }
              getKey={(series) => series.id}
              getLabel={seriesLabel}
              options={seriesOptions}
              placeholder="Se creará al guardar"
              searchPlaceholder="Buscar serie"
              emptyMessage="No hay series activas de este tipo."
            />
          </div>
          <div className="space-y-2">
            <Label id="invoice-method-label">Método de cobro</Label>
            <Combobox<EditorCollectionMethod>
              aria-labelledby="invoice-method-label"
              value={selectedMethod}
              onChange={(method) => setMethodId(method?.id ?? null)}
              getKey={(method) => method.id}
              getLabel={(method) => method.label}
              getDescription={(method) => METHOD_KIND_LABELS[method.kind]}
              options={methods}
              clearLabel="Ninguno"
              placeholder="Ninguno"
              searchPlaceholder="Buscar método"
              emptyMessage="Añade métodos de cobro en Ajustes."
            />
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:col-span-2">
            <div className="space-y-2">
              <Label htmlFor="invoice-issue-date">Fecha de emisión</Label>
              <Input
                id="invoice-issue-date"
                type="date"
                required
                value={issueDate}
                onChange={(event) => {
                  const nextIssueDate = event.target.value;
                  setIssueDate(nextIssueDate);
                  if (nextIssueDate) {
                    setDueDate(
                      addCalendarDays(nextIssueDate, company.default_due_days),
                    );
                  }
                }}
              />
            </div>
            {documentType === "quote" ? (
              <div className="space-y-2">
                <Label htmlFor="quote-valid-until">Válido hasta</Label>
                <Input
                  id="quote-valid-until"
                  type="date"
                  min={issueDate}
                  value={validUntil}
                  onChange={(event) => setValidUntil(event.target.value)}
                />
              </div>
            ) : hasDueDate(documentType) ? (
              <div className="space-y-2">
                <Label htmlFor="invoice-due-date">Fecha de vencimiento</Label>
                <Input
                  id="invoice-due-date"
                  type="date"
                  min={issueDate}
                  value={dueDate}
                  onChange={(event) => setDueDate(event.target.value)}
                />
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <InvoiceLines
        lines={lines}
        calculation={calculation}
        taxRates={taxRates}
        units={units}
        onUnitCreated={(unit) =>
          setUnits((current) => mergeUnits([...current, unit]))
        }
        onChange={setLines}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
        <section className="rounded-2xl border bg-card p-5">
          <Label htmlFor="invoice-notes">Observaciones (opcional)</Label>
          <textarea
            id="invoice-notes"
            className="mt-2 min-h-32 w-full resize-y rounded-lg border border-input bg-surface-sunken px-3 py-2.5 text-sm focus-visible:border-ring focus-visible:bg-card"
            maxLength={5000}
            placeholder="Condiciones, referencia o mensaje para el cliente"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
        </section>

        <div className="space-y-4 lg:sticky lg:top-20">
          <aside
            className="rounded-2xl bg-secondary p-6 text-secondary-foreground"
            aria-labelledby="invoice-summary-title"
          >
            <h2
              id="invoice-summary-title"
              className="text-xs font-extrabold tracking-[0.12em] text-brand-ink-on-dark uppercase"
            >
              Total a cobrar
            </h2>
            {calculation ? (
              <>
                <p className="mt-2 text-4xl font-black tabular-nums">
                  {formatEur(createCents(calculation.totalCents))}
                </p>
                <dl className="mt-5 space-y-2.5 border-t border-white/15 pt-4 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#C9CCD3]">Base imponible</dt>
                    <dd className="font-bold tabular-nums">
                      {formatEur(createCents(calculation.subtotalCents))}
                    </dd>
                  </div>
                  {calculation.taxBreakdown.map((tax) => (
                    <div
                      key={`${tax.name}-${tax.rate}`}
                      className="flex justify-between gap-4"
                    >
                      <dt className="text-[#C9CCD3]">
                        {tax.name} {Number(tax.rate).toLocaleString("es-ES")} %
                      </dt>
                      <dd className="font-bold tabular-nums">
                        {formatEur(createCents(tax.taxCents))}
                      </dd>
                    </div>
                  ))}
                  {calculation.retentionCents > 0 ? (
                    <div className="flex justify-between gap-4">
                      <dt className="text-[#C9CCD3]">
                        Retención (
                        {Number(company.retention_rate).toLocaleString("es-ES")}{" "}
                        %)
                      </dt>
                      <dd className="font-bold tabular-nums">
                        -{formatEur(createCents(calculation.retentionCents))}
                      </dd>
                    </div>
                  ) : null}
                </dl>
              </>
            ) : (
              <p className="mt-3 text-sm text-[#C9CCD3]">
                Completa cantidad, precio e impuesto para ver los totales.
              </p>
            )}
          </aside>
          <p className="rounded-2xl border border-border bg-card p-4 text-sm text-muted-foreground">
            <span className="font-extrabold text-foreground">
              Al emitir, el documento no se puede modificar.
            </span>{" "}
            Recibe su número correlativo y, si hay que corregirlo, se anula o se
            rectifica.
          </p>
        </div>
      </div>

      {loadError ? (
        <p role="alert" className="text-sm text-destructive">
          {loadError}
        </p>
      ) : null}
      {saveAction.error ? (
        <p role="alert" className="text-sm text-destructive">
          {saveAction.error}
        </p>
      ) : null}

      <div className="sticky bottom-4 z-10 flex flex-col-reverse gap-2 rounded-2xl border bg-card/95 p-3 shadow-[0_8px_24px_rgba(37,42,52,0.12)] backdrop-blur sm:flex-row sm:items-center sm:justify-end">
        <p className="mr-auto hidden text-sm font-semibold text-muted-foreground sm:block">
          Borrador · el número se asigna al emitir
        </p>
        <Button type="button" variant="ghost" asChild>
          <Link href={documentId ? `/documents/${documentId}` : "/documents"}>
            Cancelar
          </Link>
        </Button>
        <Button type="submit" disabled={saveAction.isLoading}>
          {saveAction.isLoading ? "Guardando borrador…" : "Guardar borrador"}
        </Button>
      </div>
    </form>
  );
}
