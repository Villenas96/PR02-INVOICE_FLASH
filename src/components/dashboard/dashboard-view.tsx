"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { PaymentStatusBadge } from "@/components/documents/payment-status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardEyebrow } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { apiRequest } from "@/lib/api/client";
import { createCents, formatEur } from "@/lib/money";

type PaymentStatus = "overdue" | "paid" | "partial" | "pending";

interface DashboardTotals {
  paid_cents: number;
  pending_cents: number;
  overdue_cents: number;
  counts_by_status: Record<PaymentStatus, number>;
}

interface InvoiceListItem {
  id: string;
  full_number: string | null;
  client_id: string | null;
  issue_date: string;
  due_date: string | null;
  total_cents: number;
  paid_cents: number;
  outstanding_cents: number;
  payment_status: PaymentStatus | null;
}

interface InvoicePage {
  items: InvoiceListItem[];
  next_cursor: string | null;
}

interface ClientOption {
  id: string;
  name: string;
}

function formattedDate(date: string): string {
  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year}`;
}

export function DashboardView() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [clientId, setClientId] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [totals, setTotals] = useState<DashboardTotals>();
  const [items, setItems] = useState<InvoiceListItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    apiRequest<{ items: ClientOption[] }>("/api/v1/clients?limit=100")
      .then((page) => setClients(page.items))
      .catch(() => setClients([]));
  }, []);

  const dashboardPath = useCallback(() => {
    const params = new URLSearchParams();
    if (from) {
      params.set("from", from);
    }
    if (to) {
      params.set("to", to);
    }
    const query = params.toString();
    return query ? `/api/v1/dashboard?${query}` : "/api/v1/dashboard";
  }, [from, to]);

  const documentsPath = useCallback(
    (cursor?: string) => {
      const params = new URLSearchParams({ type: "invoice", limit: "25" });
      if (from) {
        params.set("from", from);
      }
      if (to) {
        params.set("to", to);
      }
      if (clientId) {
        params.set("client_id", clientId);
      }
      if (paymentStatus) {
        params.set("payment_status", paymentStatus);
      }
      if (cursor) {
        params.set("cursor", cursor);
      }
      return `/api/v1/documents?${params.toString()}`;
    },
    [clientId, from, paymentStatus, to],
  );

  const loadFirstPage = useCallback(
    async (signal?: AbortSignal) => {
      setIsLoading(true);
      setError(undefined);
      try {
        const [dashboardTotals, documentPage] = await Promise.all([
          apiRequest<DashboardTotals>(dashboardPath(), { signal }),
          apiRequest<InvoicePage>(documentsPath(), { signal }),
        ]);
        setTotals(dashboardTotals);
        setItems(documentPage.items);
        setNextCursor(documentPage.next_cursor);
      } catch (loadError) {
        if (
          loadError instanceof DOMException &&
          loadError.name === "AbortError"
        ) {
          return;
        }
        setError(
          loadError instanceof Error
            ? loadError.message
            : "No se ha podido cargar el panel de cobros.",
        );
      } finally {
        if (!signal?.aborted) {
          setIsLoading(false);
        }
      }
    },
    [dashboardPath, documentsPath],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadFirstPage(controller.signal);
    return () => controller.abort();
  }, [loadFirstPage]);

  async function loadMore() {
    if (!nextCursor || isLoadingMore) {
      return;
    }
    setIsLoadingMore(true);
    setError(undefined);
    try {
      const page = await apiRequest<InvoicePage>(documentsPath(nextCursor));
      setItems((current) => [...current, ...page.items]);
      setNextCursor(page.next_cursor);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "No se han podido cargar más facturas.",
      );
    } finally {
      setIsLoadingMore(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 rounded-2xl border bg-card p-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2">
          <Label htmlFor="dashboard-from">Desde</Label>
          <Input
            id="dashboard-from"
            type="date"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="dashboard-to">Hasta</Label>
          <Input
            id="dashboard-to"
            type="date"
            value={to}
            onChange={(event) => setTo(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="dashboard-client">Cliente</Label>
          <select
            id="dashboard-client"
            className="h-11 w-full rounded-lg border border-input bg-surface-sunken px-3 text-sm font-semibold"
            value={clientId}
            onChange={(event) => setClientId(event.target.value)}
          >
            <option value="">Todos</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.name}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="dashboard-status">Estado de cobro</Label>
          <select
            id="dashboard-status"
            className="h-11 w-full rounded-lg border border-input bg-surface-sunken px-3 text-sm font-semibold"
            value={paymentStatus}
            onChange={(event) => setPaymentStatus(event.target.value)}
          >
            <option value="">Todos</option>
            <option value="pending">Pendiente</option>
            <option value="partial">Parcial</option>
            <option value="paid">Pagada</option>
            <option value="overdue">Vencida</option>
          </select>
        </div>
      </div>

      {error ? (
        <div className="rounded-lg border border-[#F3C4BD] bg-[#FBE3E0] p-4">
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => loadFirstPage()}
          >
            Reintentar
          </Button>
        </div>
      ) : null}

      {isLoading ? (
        <output className="block h-40 animate-pulse rounded-xl border bg-muted/50">
          <span className="sr-only">Cargando panel de cobros…</span>
        </output>
      ) : totals ? (
        <section
          aria-label="Resumen de cobros"
          className="grid gap-4 sm:grid-cols-3"
        >
          <Card padding="lg">
            <CardEyebrow>Cobrado</CardEyebrow>
            <p
              className="mt-2 text-3xl font-black tabular-nums sm:text-[2.125rem]"
              data-testid="dashboard-paid-total"
            >
              {formatEur(createCents(totals.paid_cents))}
            </p>
            <p className="mt-1 text-sm font-semibold text-muted-foreground">
              {totals.counts_by_status.paid} facturas pagadas
            </p>
          </Card>
          <Card padding="lg">
            <p className="text-xs font-extrabold tracking-[0.12em] text-[#7A4F00] uppercase">
              Pendiente
            </p>
            <p
              className="mt-2 text-3xl font-black tabular-nums sm:text-[2.125rem]"
              data-testid="dashboard-pending-total"
            >
              {formatEur(createCents(totals.pending_cents))}
            </p>
            <p className="mt-1 text-sm font-semibold text-muted-foreground">
              {totals.counts_by_status.pending +
                totals.counts_by_status.partial}{" "}
              por cobrar
            </p>
          </Card>
          <Card tone="graphite" padding="lg">
            <p className="text-xs font-extrabold tracking-[0.12em] text-[#FFB4A8] uppercase">
              Vencido
            </p>
            <p
              className="mt-2 text-3xl font-black tabular-nums sm:text-[2.125rem]"
              data-testid="dashboard-overdue-total"
            >
              {formatEur(createCents(totals.overdue_cents))}
            </p>
            <p className="mt-1 text-sm font-semibold text-[#C9CCD3]">
              {totals.counts_by_status.overdue} facturas vencidas
              {totals.counts_by_status.overdue > 0 ? (
                <>
                  {" · "}
                  <button
                    type="button"
                    className="font-extrabold text-brand-ink-on-dark underline underline-offset-4 hover:no-underline"
                    onClick={() => setPaymentStatus("overdue")}
                  >
                    Ver vencidas
                  </button>
                </>
              ) : null}
            </p>
          </Card>
        </section>
      ) : null}

      {!isLoading && items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-input bg-card p-10 text-center">
          <h2 className="text-lg font-black">
            No hay facturas con estos filtros
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Ajusta el periodo, el cliente o el estado de cobro.
          </p>
        </div>
      ) : !isLoading ? (
        <div className="overflow-hidden rounded-2xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Factura</TableHead>
                <TableHead>Emisión</TableHead>
                <TableHead>Vencimiento</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Cobrado</TableHead>
                <TableHead className="text-right">Pendiente</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((invoice) => (
                <TableRow key={invoice.id}>
                  <TableCell>
                    <Link
                      className="font-extrabold text-brand-ink underline-offset-4 hover:underline"
                      href={`/documents/${invoice.id}`}
                    >
                      {invoice.full_number ?? invoice.id}
                    </Link>
                  </TableCell>
                  <TableCell>{formattedDate(invoice.issue_date)}</TableCell>
                  <TableCell>
                    {invoice.due_date ? formattedDate(invoice.due_date) : "—"}
                  </TableCell>
                  <TableCell>
                    {invoice.payment_status ? (
                      <PaymentStatusBadge status={invoice.payment_status} />
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatEur(createCents(invoice.paid_cents))}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatEur(createCents(invoice.outstanding_cents))}
                  </TableCell>
                  <TableCell className="text-right font-extrabold tabular-nums">
                    {formatEur(createCents(invoice.total_cents))}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : null}

      {nextCursor && !isLoading ? (
        <Button
          type="button"
          variant="outline"
          disabled={isLoadingMore}
          onClick={loadMore}
        >
          {isLoadingMore ? "Cargando…" : "Cargar más facturas"}
        </Button>
      ) : null}
    </div>
  );
}
