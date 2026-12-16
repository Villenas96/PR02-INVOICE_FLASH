# UI Contracts: componentes de marca

**Date**: 2026-12-15 | **Plan**: [../plan.md](../plan.md)

Esta feature no expone ni modifica endpoints: los contratos de [../../002-factum-improvements/contracts/api.md](../../002-factum-improvements/contracts/api.md) siguen vigentes sin cambios. Lo que se fija aquí es la interfaz pública de los componentes compartidos nuevos o modificados, para que todas las pantallas los usen igual (FR-002).

## `BrandLogo` — `src/components/brand/brand-logo.tsx`

```ts
type BrandLogoProps = {
  variant?: "full" | "mark";   // default "mark"
  withName?: boolean;          // "mark" + wordmark en texto Nunito 900; default true
  size?: "sm" | "md" | "lg";   // alto del símbolo 24 / 34 / 48 px; "full": 96 / 140 / 200 px
  href?: string;               // si se da, envuelve en <Link> con aria-label "FACTUM, inicio"
  className?: string;
};
```

- `variant="full"` renderiza la imagen con `alt="FACTUM"`; `variant="mark"` con `withName` renderiza la imagen con `alt=""` y el texto `BRAND_NAME` visible.
- Server Component (sin estado).

## `Mascot` — `src/components/brand/mascot.tsx`

```ts
type MascotProps = {
  size?: "sm" | "md" | "lg";   // 92 / 200 / 400 px de ancho
  speech?: string;             // bocadillo grafito opcional
  className?: string;
};
```

- Imagen decorativa (`alt=""`, `aria-hidden="true"`); el texto de `speech` sí es contenido visible y accesible.
- Solo importable desde los ficheros de la lista blanca de `tests/unit/mascot-usage.test.ts`.

## `PaymentStatusBadge` — `src/components/documents/payment-status-badge.tsx`

```ts
type PaymentStatusBadgeProps = {
  status: "paid" | "pending" | "partial" | "overdue" | "draft";
  className?: string;
};
```

- Etiquetas y variantes según [../data-model.md §2](../data-model.md). Sustituye todos los mapas locales estado → `Badge`.

## `Badge` (modificado) — `src/components/ui/badge.tsx`

- Variantes añadidas: `success`, `warning`, `info`, `danger`, `neutral`. Las existentes (`default`, `secondary`, `destructive`, `outline`, `ghost`, `link`) se mantienen con los nuevos tokens. Alto 24 px, padding horizontal 12 px, 13 px/800.

## `Button` (modificado) — `src/components/ui/button.tsx`

| Variante | Aspecto |
|---|---|
| `default` | Turquesa `--primary`, texto `--primary-foreground`, hover 8 % más oscuro |
| `secondary` | Grafito, texto marfil |
| `outline` | Blanco, borde `--input`, texto grafito |
| `ghost` | Transparente, hover `--accent` |
| `destructive` | Blanco, borde y texto `--destructive` |
| `link` | Texto `--brand-ink`, subrayado al hover |

| Tamaño | Alto |
|---|---|
| `default`, `lg` | 44 px |
| `sm` | 36 px (solo acciones compactas en tablas, menús y barras) |
| `icon` | 44 × 44 · `icon-sm` 36 × 36 |

Foco: `outline 2px var(--ring)` con `offset 2px` + halo `--brand-soft`. Firma de props sin cambios (compatibilidad total).

## `Card` (nuevo) — `src/components/ui/card.tsx`

```ts
type CardProps = React.ComponentProps<"section"> & {
  tone?: "surface" | "graphite";   // default "surface" (blanco); "graphite" para totales y vencido
  padding?: "md" | "lg";           // 20 / 28 px
};
```

- Radio `rounded-2xl` (≈ 22 px), sin sombra; `graphite` aplica `--secondary`/`--secondary-foreground`.

## `AppSidebar` / `AppTopbar` / `MobileNav` — `src/components/navigation/`

```ts
type AppSidebarProps = {
  navigation: Navigation;          // de buildNavigation, sin cambios
  readOnly: boolean;               // gestoría: sin «Nueva factura» ni upsell
  plan: { label: string; usage: UsageResponse[] } | null;
};
type AppTopbarProps = {
  companyName: string | null;
  activeCompanyId: string | null;
  navigation: Navigation;          // para MobileNav
  readOnly: boolean;
};
```

- `AppSidebar`: visible ≥ 1024 px; `nav aria-label="Principal"`; enlace activo con `aria-current="page"` (misma función `isActive` que hoy, movida a `src/lib/navigation.ts` como función pura con prueba unitaria).
- `MobileNav`: < 1024 px; botón `aria-label="Abrir menú"` con `aria-expanded`; diálogo lateral con foco atrapado, cierre con Escape, con el botón y al cambiar de ruta.
- `AppNav` actual se elimina al quedar sustituido (sin código muerto).

## Invariantes de comportamiento (todas las pantallas)

- Mismas rutas, mismos endpoints, mismos permisos y mismas entradas de navegación por plan y rol que antes (FR-023).
- Los `data-testid` existentes se conservan.
