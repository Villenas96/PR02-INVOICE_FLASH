import { BrandLogo } from "@/components/brand/brand-logo";

const VALUES = [
  ["Simple", "una factura en menos de un minuto"],
  ["Cercana", "te habla claro, sin tecnicismos"],
  ["Fiable", "numeración correlativa y documentos inalterables"],
] as const;

/** Graphite brand panel shown next to the access forms (≥ 1024 px). */
export function AuthAside({
  eyebrow,
  title,
  text,
}: {
  eyebrow: string;
  title: string;
  text: string;
}) {
  return (
    <aside className="relative hidden flex-col justify-between overflow-hidden rounded-3xl bg-secondary p-10 text-secondary-foreground lg:flex">
      <div className="rounded-2xl bg-background px-4 py-3 self-start">
        <BrandLogo size="sm" />
      </div>
      <div className="max-w-md">
        <p className="text-xs font-extrabold tracking-[0.14em] text-brand-ink-on-dark uppercase">
          {eyebrow}
        </p>
        <p className="mt-3 text-4xl leading-tight font-black">{title}</p>
        <p className="mt-4 text-lg text-[#C9CCD3]">{text}</p>
      </div>
      <ul className="space-y-3 text-sm">
        {VALUES.map(([value, description]) => (
          <li key={value} className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="mt-1.5 size-2 shrink-0 rounded-full bg-primary"
            />
            <span>
              <strong className="font-extrabold">{value}:</strong>{" "}
              <span className="text-[#C9CCD3]">{description}</span>
            </span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
