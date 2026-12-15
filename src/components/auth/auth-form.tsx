"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthAside } from "@/components/auth/auth-aside";
import { BrandLogo } from "@/components/brand/brand-logo";
import { useMutation } from "@/components/ui/async-action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import { BRAND_NAME } from "@/lib/brand";
import { safeNextPath } from "@/lib/safe-next";

type AuthMode = "login" | "register" | "forgot-password" | "reset-password";

const content: Record<
  AuthMode,
  {
    title: string;
    description: string;
    submitLabel: string;
    aside: { eyebrow: string; title: string; text: string };
  }
> = {
  login: {
    title: `Entra en ${BRAND_NAME}`,
    description: "Gestiona tus facturas y cobros en un solo lugar.",
    submitLabel: "Entrar",
    aside: {
      eyebrow: "Hola de nuevo",
      title: "Tus cobros, donde los dejaste.",
      text: "Entra para ver qué te han pagado y qué falta por cobrar.",
    },
  },
  register: {
    title: "Crea tu cuenta",
    description: "Empieza a facturar en menos de diez minutos.",
    submitLabel: "Crear cuenta",
    aside: {
      eyebrow: "Empieza gratis",
      title: "Tu primera factura, hoy.",
      text: "Sin tarjeta. El plan Básico incluye 5 documentos de cada tipo al mes.",
    },
  },
  "forgot-password": {
    title: "¿Has olvidado tu contraseña?",
    description: `Escribe el correo con el que entras en ${BRAND_NAME}.`,
    submitLabel: "Enviar enlace",
    aside: {
      eyebrow: "Sin problema",
      title: "Te ayudamos a volver a entrar.",
      text: "Te enviamos un enlace para crear una contraseña nueva.",
    },
  },
  "reset-password": {
    title: "Crea una contraseña nueva",
    description:
      "Usa una contraseña segura que no reutilices en otros servicios.",
    submitLabel: "Guardar contraseña",
    aside: {
      eyebrow: "Casi está",
      title: "Elige una contraseña nueva.",
      text: "Después podrás entrar con ella desde cualquier dispositivo.",
    },
  },
};

function errorFromResponse(response: { error?: { message?: string } | null }) {
  if (response.error) {
    throw new Error(
      response.error.message ?? "No se ha podido completar la acción.",
    );
  }
}

export function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const { error, isLoading, run, status } = useMutation<null>({
    refresh: false,
  });
  const copy = content[mode];

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(false);

    const result = await run(async () => {
      if (mode === "login") {
        const response = await authClient.signIn.email({
          email,
          password,
          callbackURL: "/documents",
        });
        errorFromResponse(response);
        return null;
      }

      if (mode === "register") {
        const response = await authClient.signUp.email({
          name,
          email,
          password,
        });
        errorFromResponse(response);
        return null;
      }

      if (mode === "forgot-password") {
        const response = await authClient.requestPasswordReset({
          email,
          redirectTo: `${window.location.origin}/reset-password`,
        });
        errorFromResponse(response);
        return null;
      }

      const token = new URLSearchParams(window.location.search).get("token");
      if (!token) {
        throw new Error(
          "El enlace de recuperación no es válido o ha caducado.",
        );
      }
      const response = await authClient.resetPassword({
        newPassword: password,
        token,
      });
      errorFromResponse(response);
      return null;
    });

    if (result === undefined) {
      return;
    }

    if (mode === "login") {
      // An assistant asked for authorization before the user was signed in:
      // resume the OAuth flow with the signed query it arrived with.
      const params = new URLSearchParams(window.location.search);
      if (params.has("sig") && params.has("client_id")) {
        window.location.assign(
          `/api/auth/oauth2/authorize?${params.toString()}`,
        );
        return;
      }
      router.replace(
        safeNextPath(
          new URLSearchParams(window.location.search).get("next"),
          window.location.origin,
        ) ?? "/documents",
      );
      router.refresh();
      return;
    }

    setSubmitted(true);
  }

  return (
    <main className="grid min-h-screen gap-6 bg-background p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <AuthAside {...copy.aside} />
      <section className="flex items-center justify-center py-6">
        <div className="w-full max-w-md">
          <div className="mb-8 space-y-3">
            <BrandLogo href="/" size="md" className="lg:hidden" />
            <h1 className="text-3xl font-black tracking-tight">{copy.title}</h1>
            <p className="text-muted-foreground">{copy.description}</p>
          </div>

          <form className="space-y-5" onSubmit={handleSubmit} noValidate>
            {mode === "register" ? (
              <div className="space-y-2">
                <Label htmlFor="name">Tu nombre</Label>
                <Input
                  id="name"
                  autoComplete="name"
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </div>
            ) : null}

            {mode !== "reset-password" ? (
              <div className="space-y-2">
                <Label htmlFor="email">Correo electrónico</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </div>
            ) : null}

            {mode !== "forgot-password" ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-4">
                  <Label htmlFor="password">
                    {mode === "reset-password"
                      ? "Nueva contraseña"
                      : "Contraseña"}
                  </Label>
                  {mode === "login" ? (
                    <Link
                      href="/forgot-password"
                      className="text-sm font-bold text-brand-ink underline-offset-4 hover:underline"
                    >
                      ¿La has olvidado?
                    </Link>
                  ) : null}
                </div>
                <Input
                  id="password"
                  type="password"
                  autoComplete={
                    mode === "reset-password"
                      ? "new-password"
                      : "current-password"
                  }
                  minLength={8}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </div>
            ) : null}

            {status === "error" ? (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
            {submitted ? (
              <output
                className="block rounded-xl bg-accent p-3 text-sm font-bold text-accent-foreground"
                aria-live="polite"
              >
                {mode === "forgot-password"
                  ? "Si existe una cuenta, recibirás instrucciones en breve."
                  : "Revisa tu correo para verificar la cuenta antes de iniciar sesión."}
              </output>
            ) : null}

            <Button
              className="w-full"
              size="lg"
              type="submit"
              disabled={isLoading}
            >
              {isLoading ? "Procesando…" : copy.submitLabel}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {mode === "login" ? (
              <>
                ¿Aún no tienes cuenta?{" "}
                <Link
                  href="/register"
                  className="font-extrabold text-brand-ink underline-offset-4 hover:underline"
                >
                  Regístrate
                </Link>
              </>
            ) : (
              <>
                ¿Ya tienes una cuenta?{" "}
                <Link
                  href="/login"
                  className="font-extrabold text-brand-ink underline-offset-4 hover:underline"
                >
                  Inicia sesión
                </Link>
              </>
            )}
          </p>
        </div>
      </section>
    </main>
  );
}
