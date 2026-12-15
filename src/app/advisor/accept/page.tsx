import { headers } from "next/headers";
import Link from "next/link";

import { AcceptInvitation } from "@/components/advisor/accept-invitation";
import { AuthAside } from "@/components/auth/auth-aside";
import { BrandLogo } from "@/components/brand/brand-logo";
import { auth } from "@/lib/auth";

/** Landing of the advisor invitation email (FR-050). */
export default async function AcceptAdvisorInvitationPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { token } = await searchParams;
  const session = await auth.api.getSession({ headers: await headers() });
  const validToken = typeof token === "string" && token.length > 0;
  const next = validToken
    ? `/advisor/accept?token=${encodeURIComponent(token)}`
    : "/advisor/accept";

  return (
    <main className="grid min-h-screen gap-6 bg-background p-4 sm:p-6 lg:grid-cols-2">
      <AuthAside
        eyebrow="Acceso de gestoría"
        title="Consulta y exporta, sin tocar nada."
        text="Tu cliente te da acceso de solo lectura a sus documentos, clientes y cobros."
      />
      <section className="flex items-center justify-center py-6">
        <div className="w-full max-w-md space-y-4">
          <BrandLogo href="/" className="lg:hidden" />
          <p className="eyebrow">Invitación</p>
          <h1 className="text-3xl font-black tracking-tight">
            Invitación para tu gestoría
          </h1>
          {!validToken ? (
            <p role="alert" className="text-sm text-destructive">
              El enlace de invitación no es válido. Pide a tu cliente que te
              envíe uno nuevo.
            </p>
          ) : session ? (
            <>
              <p className="text-sm text-muted-foreground">
                Vas a acceder como gestoría con la cuenta {session.user.email}.
                Podrás consultar y exportar, pero no modificar nada.
              </p>
              <AcceptInvitation token={token} />
            </>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">
                Entra o crea tu cuenta con el email en el que recibiste la
                invitación y vuelve a abrir este enlace.
              </p>
              <div className="flex flex-wrap gap-2">
                <Link
                  className="inline-flex h-11 items-center rounded-lg bg-primary px-5 text-sm font-extrabold text-primary-foreground hover:bg-[#1AA595]"
                  href={`/login?next=${encodeURIComponent(next)}`}
                >
                  Entrar
                </Link>
                <Link
                  className="inline-flex h-11 items-center rounded-lg border border-input bg-card px-5 text-sm font-extrabold hover:bg-accent"
                  href="/register"
                >
                  Crear cuenta
                </Link>
              </div>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
