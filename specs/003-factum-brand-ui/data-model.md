# Data Model: Interfaz FACTUM según el brand book

**Date**: 2026-12-15 | **Plan**: [plan.md](./plan.md) | **Spec**: [spec.md](./spec.md)

Esta feature **no cambia el esquema de base de datos** ni ningún DTO de la API. Las «entidades» son de presentación: tokens de diseño, la correspondencia visual de estados y los recursos de marca. Todos viven en código fuente versionado.

## 1. Tokens de marca (`BrandToken`)

Fuente única en `src/lib/brand.ts` (objeto `BRAND_TOKENS`, usado por la prueba de contraste) y reflejada como variables CSS en `src/app/globals.css` (`:root`). Una prueba unitaria compara ambos para que no diverjan.

| Variable CSS | Valor | Uso | Contraste verificado |
|---|---|---|---|
| `--background` | `#F5F3EE` (Marfil) | Fondo de la app | — |
| `--foreground` | `#252A34` (Grafito) | Texto principal | 12,98:1 sobre Marfil · 14,39:1 sobre Blanco |
| `--card`, `--popover` | `#FFFFFF` | Tarjetas, menús, diálogos | — |
| `--card-foreground`, `--popover-foreground` | `#252A34` | Texto en superficies | 14,39:1 |
| `--primary` | `#20B8A6` (Turquesa) | Relleno de la acción principal | No se usa como texto (2,48:1) |
| `--primary-foreground` | `#1B1F27` | Texto sobre turquesa | 6,66:1 |
| `--secondary` | `#252A34` | Botón de confianza / bloques grafito | — |
| `--secondary-foreground` | `#F5F3EE` | Texto sobre grafito | 12,98:1 |
| `--muted` | `#ECE8DF` | Fondos neutros, chip borrador | — |
| `--muted-foreground` | `#5E6370` | Texto secundario | 6,01:1 Blanco · 5,42:1 Marfil |
| `--accent` | `#DDF4F0` | Hover/seleccionado suave | — |
| `--accent-foreground` | `#0A6157` | Texto sobre accent | 6,39:1 |
| `--border` | `#E6E2D9` | Separadores y contornos de tarjeta (no controles) | decorativo |
| `--input` | `#8A8577` | Borde de campos y botones `outline` | 3,68:1 (≥ 3, WCAG 1.4.11) |
| `--ring` | `#0B7468` | Contorno de foco (2 px) | 5,66:1 Blanco · 5,10:1 Marfil |
| `--destructive` | `#9B2619` | Texto/borde de acciones destructivas y errores | 7,82:1 Blanco |
| `--radius` | `0.75rem` | 12 px controles; `rounded-2xl` ≈ 22 px tarjetas | — |
| `--brand-ink` | `#0B7468` | Enlaces, etiquetas en versalitas, iconos activos | 5,66:1 · 5,42:1 sobre `#FBFAF7` |
| `--brand-soft` | `#DDF4F0` | Halo de foco, fondos turquesa suaves | — |
| `--brand-ink-on-dark` | `#7FDCCF` | Enlaces/etiquetas sobre grafito | 8,94:1 |
| `--surface-sunken` | `#FBFAF7` | Fondo de campos | — |
| `--chart-1…5` | `#20B8A6`, `#0B7468`, `#E8A93A`, `#5B7FC4`, `#252A34` | Gráficos del panel Pro | se distinguen también por luminosidad |
| `--sidebar*` | mismos valores que fondo/foreground/primary/ring | Barra lateral | — |

**Tipografía**: `--font-sans` = Nunito (400, 600, 700, 800, 900) con reserva `system-ui, sans-serif`; `--font-heading` = la misma. Escala usada en el lienzo: display 40–60/900, título de página 36/900, título de sección 22/900, etiqueta 12–13/800 versalitas con tracking 0,08–0,14 em, texto 15–16/400–700, cifras KPI 34/900 `tabular-nums`.

**Reglas de validación**:
- Todo par texto/fondo declarado en `BRAND_TOKENS.textPairs` ≥ 4,5:1 (≥ 3:1 si es ≥ 24 px o ≥ 18,66 px en negrita).
- Todo par borde-de-control/fondo y foco/fondo ≥ 3:1.
- `--primary` nunca aparece en `BRAND_TOKENS.textPairs` como color de texto sobre fondo claro (FR-006).

## 2. Estado de cobro visual (`PaymentStatusStyle`)

Correspondencia fija en `src/components/documents/payment-status-badge.tsx`. El estado de cobro sigue **derivado en consulta** (regla del proyecto); aquí solo se decide cómo se pinta.

| Estado (valor existente) | Etiqueta | Variante `Badge` | Fondo | Texto | Contraste |
|---|---|---|---|---|---|
| `paid` | Pagada | `success` | `#DDF4F0` | `#0A6157` | 6,39:1 |
| `pending` | Pendiente | `warning` | `#FCEFD6` | `#7A4F00` | 6,27:1 |
| `partial` | Parcial | `info` | `#E4EBF8` | `#2B4A85` | 7,24:1 |
| `overdue` | Vencida | `danger` | `#FBE3E0` | `#9B2619` | 6,39:1 |
| *(documento en borrador)* | Borrador | `neutral` | `#ECE8DF` | `#3D424D` | 8,24:1 |

Los colores difieren también en luminosidad y siempre llevan texto (no se depende solo del color). Los indicadores del Resumen reutilizan el texto de estado como color del punto/etiqueta: Cobrado `--brand-ink`, Pendiente `#7A4F00`, Vencido en bloque grafito con etiqueta `#FFB4A8` (8,46:1) y enlace `--brand-ink-on-dark`.

## 3. Recurso de marca (`BrandAsset`)

| Recurso | Fichero | Tamaño | Uso permitido |
|---|---|---|---|
| Logotipo completo | `public/brand/factum-logo.webp` | 699×583 | Login/registro/recuperación, landing, aceptación de gestoría |
| Símbolo | `public/brand/factum-mark.webp` | 250×256 | Barra lateral y barra móvil (junto al nombre en texto), enlace público discreto |
| Icono de pestaña | `src/app/icon.png`, `src/app/apple-icon.png` | 512 / 180 | Navegador y accesos directos |
| Mascota | `public/brand/factum-mascot.webp` | 640×585, alfa | Solo: wizard de onboarding, banner de primeros pasos, estados vacíos iniciales, confirmación de primera factura emitida |

**Reglas**:
- La mascota es decorativa (`alt=""`, `aria-hidden`) y nunca comparte tarjeta con importes, IVA, vencidos, tablas o datos fiscales (FR-020); la lista blanca de ficheros que la importan la impone `tests/unit/mascot-usage.test.ts`.
- El logotipo siempre acompaña o contiene el nombre «FACTUM» legible por lectores de pantalla.

## 4. Constantes de marca

`src/lib/brand.ts`: `BRAND_NAME = "FACTUM"`, `BRAND_TAGLINE = "Tú a lo tuyo. FACTUM al resto."`, `BRAND_TOKENS` (sección 1). Sin dependencias; importable desde servidor, cliente y plantillas de correo.
