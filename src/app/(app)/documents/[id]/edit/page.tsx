import { OwnerOnly } from "@/components/access/owner-only";
import { InvoiceEditor } from "@/components/documents/editor/invoice-editor";
import { duplicateWarningTexts } from "@/lib/documents/duplicate-warnings";

export default async function EditDocumentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const warnings = duplicateWarningTexts(query.warnings);
  return (
    <OwnerOnly>
      <div className="space-y-8">
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">Borrador</p>
          <p className="eyebrow">Borrador · el número se asigna al emitir</p>
          <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
            Editar borrador
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
            Los cambios no consumen numeración ni cuentan para el límite
            mensual.
          </p>
        </div>
        {warnings.length > 0 ? (
          <aside
            aria-label="Avisos del duplicado"
            className="space-y-1 rounded-xl border border-[#F1D9A6] bg-[#FCEFD6] p-4 text-sm text-[#5C3B00]"
          >
            {warnings.map((warning) => (
              <p key={warning}>{warning}</p>
            ))}
          </aside>
        ) : null}
        <InvoiceEditor documentId={id} />
      </div>
    </OwnerOnly>
  );
}
