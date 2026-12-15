import Image from "next/image";
import { notFound } from "next/navigation";

import { CopyButton } from "@/components/documents/copy-button";
import { PrintableDocument } from "@/components/documents/printable-document";
import { BRAND_NAME } from "@/lib/brand";
import { DOCUMENT_TYPE_LABELS } from "@/lib/documents/labels";
import { createCents, formatEur } from "@/lib/money";
import { type DocumentDetail, getDocumentDetail } from "@/services/documents";
import { printableFromDocument } from "@/services/printable";
import { resolveSharedDocument } from "@/services/shared-document";

function formattedDate(date: string): string {
  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year}`;
}

/**
 * Public view of a shared document: the same content as the PDF and the
 * printable view (logos, units, payment block, observations), built only
 * from the frozen snapshots. The issuer leads; FACTUM stays discreet.
 */
export default async function SharedDocumentPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const shared = await resolveSharedDocument(token);
  const document = shared
    ? await getDocumentDetail<DocumentDetail>({
        companyId: shared.companyId,
        documentId: shared.documentId,
      }).catch(() => null)
    : null;
  if (!shared || !document) {
    notFound();
  }

  const base = `/d/${encodeURIComponent(token)}`;
  const data = printableFromDocument(document, (key) =>
    key === shared.issuerLogoKey
      ? `${base}/logo/issuer`
      : `${base}/logo/client`,
  );
  const title = DOCUMENT_TYPE_LABELS[data.documentType].singular;
  const payment = data.documentType === "invoice" ? data.payment : null;

  return (
    <div className="min-h-screen bg-background">
      <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <header className="flex flex-wrap items-center gap-4">
          {data.issuer?.logoUrl ? (
            // biome-ignore lint/performance/noImgElement: private R2 logo served by the share route.
            <img
              src={data.issuer.logoUrl}
              alt=""
              className="max-h-12 max-w-32 object-contain"
            />
          ) : data.issuer ? (
            <span
              aria-hidden="true"
              className="flex size-12 items-center justify-center rounded-xl bg-secondary text-lg font-black text-secondary-foreground"
            >
              {data.issuer.name.slice(0, 2).toUpperCase()}
            </span>
          ) : null}
          <div className="min-w-0">
            <p className="eyebrow">{title}</p>
            <p className="truncate text-xl font-black">
              {data.issuer?.name ?? title}
            </p>
          </div>
        </header>

        {document.status === "voided" ? (
          <output className="block rounded-2xl border border-[#F3C4BD] bg-[#FBE3E0] p-4 text-center text-sm font-extrabold text-destructive">
            Este documento ha sido anulado.
          </output>
        ) : null}

        <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
          <div className="order-2 overflow-hidden rounded-2xl border bg-card lg:order-1">
            <PrintableDocument data={data} />
          </div>

          <aside className="order-1 space-y-4 lg:sticky lg:top-6 lg:order-2">
            <section
              aria-label="Resumen"
              className="rounded-2xl bg-secondary p-6 text-secondary-foreground"
            >
              <p className="text-xs font-extrabold tracking-[0.12em] text-brand-ink-on-dark uppercase">
                {title} {data.fullNumber ?? ""}
              </p>
              <p className="mt-2 text-4xl font-black tabular-nums">
                {formatEur(createCents(data.totalCents))}
              </p>
              {data.dueDate && data.documentType === "invoice" ? (
                <p className="mt-1 text-sm font-semibold text-[#C9CCD3]">
                  Vence el {formattedDate(data.dueDate)}
                </p>
              ) : null}
              <a
                className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-lg bg-primary px-4 text-sm font-extrabold text-[#1B1F27] hover:bg-[#1AA595]"
                href={`${base}/pdf`}
              >
                Descargar PDF
              </a>
            </section>

            {payment ? (
              <section
                aria-labelledby="how-to-pay-title"
                className="space-y-3 rounded-2xl border border-border bg-card p-5 text-sm"
              >
                <h2 id="how-to-pay-title" className="text-lg font-black">
                  Cómo pagar
                </h2>
                <p className="font-bold">{payment.label}</p>
                {payment.holder ? <p>Titular: {payment.holder}</p> : null}
                {payment.iban ? (
                  <div className="space-y-2">
                    <p className="rounded-lg bg-surface-sunken px-3 py-2 font-mono text-[0.8125rem] font-semibold break-all">
                      {payment.iban.replace(/(.{4})(?=.)/g, "$1 ")}
                    </p>
                    <CopyButton value={payment.iban} label="Copiar IBAN" />
                  </div>
                ) : null}
                {payment.phone ? <p>Bizum: {payment.phone}</p> : null}
                {payment.email_or_url ? (
                  <p className="break-all">PayPal: {payment.email_or_url}</p>
                ) : null}
              </section>
            ) : null}

            <p className="flex items-center justify-center gap-2 text-xs font-bold text-muted-foreground">
              <Image
                unoptimized
                src="/brand/factum-mark.webp"
                alt=""
                aria-hidden
                width={16}
                height={16}
              />
              Enviado con {BRAND_NAME}
            </p>
          </aside>
        </div>
      </main>
    </div>
  );
}
