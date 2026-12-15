"use client";

import { Label } from "@/components/ui/label";

export type EditableDocumentType =
  | "invoice"
  | "proforma"
  | "quote"
  | "delivery_note";

const OPTIONS: Array<{ value: EditableDocumentType; label: string }> = [
  { value: "invoice", label: "Factura" },
  { value: "proforma", label: "Proforma" },
  { value: "quote", label: "Presupuesto" },
  { value: "delivery_note", label: "Albarán" },
];

/**
 * Receipts are generated directly from a payment (FR-011) and never appear
 * as an editor option.
 */
export function DocumentTypeSelector({
  value,
  onChange,
}: {
  value: EditableDocumentType;
  onChange: (value: EditableDocumentType) => void;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor="document-type">Tipo de documento</Label>
      <select
        id="document-type"
        className="h-11 w-full rounded-lg border border-input bg-surface-sunken px-3 text-sm font-semibold"
        value={value}
        onChange={(event) =>
          onChange(event.target.value as EditableDocumentType)
        }
      >
        {OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
