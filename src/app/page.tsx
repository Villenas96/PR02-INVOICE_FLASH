import { CheckIcon } from "lucide-react";
import Link from "next/link";

import { BrandLogo } from "@/components/brand/brand-logo";
import { Mascot } from "@/components/brand/mascot";
import { Button } from "@/components/ui/button";
import { BRAND_NAME, BRAND_PROMISE, BRAND_TAGLINE } from "@/lib/brand";
import { createCents, formatEur } from "@/lib/money";
import { documentLimit, type Plan, planLabel } from "@/lib/plan";
import { publicMonthlyPrices } from "@/services/billing/public-prices";

export const dynamic = "force-dynamic";

const VALUES = [
  {
    title: "Factura en un minuto",
    text: "Elige cliente, añade conceptos guardados y emite. El número se asigna solo y sin huecos.",
  },
  {
    title: "Sabes qué te deben",
    text: "Cobrado, pendiente y vencido de un vistazo. Recordatorios automáticos para quien se retrasa.",
  },
  {
    title: "Tu gestoría, contenta",
    text: "Exporta el trimestre en Excel y PDF, o dale acceso de solo lectura para que lo coja ella.",
  },
];

const STEPS = [
  ["Pon tus datos", "Nombre, NIF y cuenta para cobrar. Una vez y listo."],
  [
    "Crea la factura",
    "Con IVA e IRPF calculados y una vista previa idéntica al PDF.",
  ],
  [
    "Envíala y cobra",
    "Por email o con un enlace. Marca el cobro o concílialo con el banco.",
  ],
] as const;

const PLAN_FEATURES: Record<Plan, string[]> = {
  basic: [
    "Facturas, proformas, presupuestos, albaranes y recibos",
    "PDF profesional y enlace para tu cliente",
  ],
  essential: [
    "Envío por email",
    "Exportación del trimestre",
    "Resumen de cobrado, pendiente y vencido",
  ],
  pro: [
    "Recurrentes y recordatorios",
    "Conciliación bancaria",
    "Acceso para tu gestoría",
    "Asistentes de IA y panel completo",
  ],
};

const FAQ = [
  [
    "¿Las facturas cumplen la normativa española?",
    "Sí: numeración correlativa sin huecos, datos fiscales completos de emisor y cliente, y desglose de IVA e IRPF. Una factura emitida no se puede editar; se anula o se rectifica.",
  ],
  [
    "¿Puedo importar mis productos?",
    "Sí. En el plan Pro puedes importar tu catálogo desde un archivo CSV. Tus clientes los das de alta una vez y quedan guardados para las siguientes facturas.",
  ],
  [
    "¿Qué pasa si bajo de plan?",
    "Nada se borra. Conservas todos tus documentos y datos; solo cambian los límites y las funciones disponibles a partir de ese momento.",
  ],
  [
    "¿Mi gestoría puede ver mis facturas?",
    "Sí. Con el plan Pro le das acceso de solo lectura: consulta y exporta, pero no puede modificar nada. Con Esencial le envías la exportación del trimestre.",
  ],
] as const;

function planLimitText(plan: Plan): string {
  return plan === "pro"
    ? "Sin límite comercial de documentos"
    : `${documentLimit(plan, "invoice").toLocaleString("es-ES")} documentos de cada tipo al mes`;
}

export default async function Home() {
  const prices = await publicMonthlyPrices();
  const plans: Plan[] = ["basic", "essential", "pro"];

  return (
    <div className="flex flex-1 flex-col bg-background">
      <header className="mx-auto flex w-full max-w-6xl items-center gap-6 px-4 py-5 sm:px-6">
        <BrandLogo href="/" />
        <nav
          aria-label="Secciones"
          className="ml-auto hidden gap-6 text-sm font-bold md:flex"
        >
          <a href="#como-funciona" className="hover:text-brand-ink">
            Cómo funciona
          </a>
          <a href="#precios" className="hover:text-brand-ink">
            Precios
          </a>
          <a href="#preguntas" className="hover:text-brand-ink">
            Preguntas
          </a>
        </nav>
        <div className="ml-auto flex gap-2 md:ml-0">
          <Button asChild variant="ghost">
            <Link href="/login">Entrar</Link>
          </Button>
          <Button asChild>
            <Link href="/register">Empieza gratis</Link>
          </Button>
        </div>
      </header>

      <main>
        <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.2fr_1fr] md:py-20">
          <div>
            <p className="eyebrow">
              Facturación para autónomos y pequeños negocios
            </p>
            <h1 className="mt-4 text-5xl leading-[1.02] font-black tracking-tight sm:text-6xl">
              {BRAND_TAGLINE}
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted-foreground">
              {BRAND_PROMISE}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/register">Crear mi primera factura</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <a href="#como-funciona">Ver cómo funciona</a>
              </Button>
            </div>
            <p className="mt-5 text-sm font-semibold text-muted-foreground">
              Gratis para empezar · Sin tarjeta · Numeración correlativa y PDF
              profesional
            </p>
          </div>
          <Mascot size="lg" speech="¡Hola! Te ayudo a empezar." />
        </section>

        <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
          <p className="eyebrow">Simple · Cercana · Fiable</p>
          <h2 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">
            Lo que necesitas, sin lo que no.
          </h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {VALUES.map((value, index) => (
              <article
                key={value.title}
                className={
                  index === 1
                    ? "rounded-2xl bg-secondary p-6 text-secondary-foreground"
                    : "rounded-2xl border border-border bg-card p-6"
                }
              >
                <h3 className="text-xl font-black">{value.title}</h3>
                <p
                  className={
                    index === 1
                      ? "mt-2 text-[#C9CCD3]"
                      : "mt-2 text-muted-foreground"
                  }
                >
                  {value.text}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section
          id="como-funciona"
          className="mx-auto w-full max-w-6xl scroll-mt-6 px-4 py-12 sm:px-6"
        >
          <h2 className="text-3xl font-black tracking-tight sm:text-4xl">
            Empieza en tres pasos
          </h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {STEPS.map(([title, text], index) => (
              <li
                key={title}
                className="rounded-2xl border border-border bg-card p-6"
              >
                <span
                  aria-hidden="true"
                  className="flex size-10 items-center justify-center rounded-full bg-primary text-lg font-black text-primary-foreground"
                >
                  {index + 1}
                </span>
                <h3 className="mt-4 text-xl font-black">{title}</h3>
                <p className="mt-2 text-muted-foreground">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section
          id="precios"
          className="mx-auto w-full max-w-6xl scroll-mt-6 px-4 py-12 sm:px-6"
        >
          <h2 className="text-3xl font-black tracking-tight sm:text-4xl">
            Precios claros
          </h2>
          <p className="mt-2 text-muted-foreground">
            Cambia de plan cuando quieras. Bajar de plan nunca borra tus datos.
          </p>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {plans.map((plan) => {
              const featured = plan === "essential";
              const price = prices[plan];
              return (
                <article
                  key={plan}
                  className={
                    featured
                      ? "flex flex-col rounded-2xl bg-secondary p-6 text-secondary-foreground"
                      : "flex flex-col rounded-2xl border border-border bg-card p-6"
                  }
                >
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-xl font-black">{planLabel(plan)}</h3>
                    {featured ? (
                      <span className="rounded-full bg-primary px-3 py-1 text-xs font-extrabold text-primary-foreground">
                        El más elegido
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-4 text-4xl font-black tabular-nums">
                    {plan === "basic"
                      ? "Gratis"
                      : price !== undefined
                        ? formatEur(createCents(price))
                        : "—"}
                    {plan !== "basic" && price !== undefined ? (
                      <span
                        className={
                          featured
                            ? "ml-1 text-base font-bold text-[#C9CCD3]"
                            : "ml-1 text-base font-bold text-muted-foreground"
                        }
                      >
                        al mes
                      </span>
                    ) : null}
                  </p>
                  <ul className="mt-5 flex-1 space-y-2.5 text-sm">
                    {[planLimitText(plan), ...PLAN_FEATURES[plan]].map(
                      (feature) => (
                        <li key={feature} className="flex gap-2">
                          <CheckIcon
                            aria-hidden="true"
                            className={
                              featured
                                ? "mt-0.5 size-4 shrink-0 text-brand-ink-on-dark"
                                : "mt-0.5 size-4 shrink-0 text-brand-ink"
                            }
                          />
                          {feature}
                        </li>
                      ),
                    )}
                  </ul>
                  <Button
                    asChild
                    className="mt-6 w-full"
                    variant={featured ? "default" : "outline"}
                  >
                    <Link href="/register">
                      {plan === "basic"
                        ? "Empezar gratis"
                        : `Probar ${planLabel(plan)}`}
                    </Link>
                  </Button>
                </article>
              );
            })}
          </div>
        </section>

        <section
          id="preguntas"
          className="mx-auto w-full max-w-3xl scroll-mt-6 px-4 py-12 sm:px-6"
        >
          <h2 className="text-3xl font-black tracking-tight sm:text-4xl">
            Preguntas frecuentes
          </h2>
          <div className="mt-6 space-y-3">
            {FAQ.map(([question, answer]) => (
              <details
                key={question}
                className="group rounded-2xl border border-border bg-card p-5"
              >
                <summary className="cursor-pointer text-lg font-extrabold">
                  {question}
                </summary>
                <p className="mt-3 text-muted-foreground">{answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="mt-12 bg-secondary text-secondary-foreground">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-10 sm:px-6">
          <p className="text-2xl font-black tracking-[0.06em]">{BRAND_NAME}</p>
          <p className="text-[#C9CCD3]">{BRAND_TAGLINE}</p>
        </div>
      </footer>
    </div>
  );
}
