# Implementation Plan: Interfaz FACTUM según el brand book

**Branch**: `claude/intelligent-meitner-os237t` | **Date**: 2026-12-15 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/003-factum-brand-ui/spec.md`

## Summary

Aplicar la identidad del Mini Brand Book de FACTUM a toda la aplicación web sin tocar comportamiento: (1) sustituir los valores de los tokens de shadcn por la paleta Marfil / Blanco / Grafito / Turquesa, Nunito y radios 12/22 px, eliminar el tema oscuro inerte y unificar el nombre en `FACTUM`; (2) cambiar la cabecera horizontal por una barra lateral responsive con logo, «Nueva factura» y tarjeta de plan; (3) reestilizar Resumen, editor de documento, onboarding y auth según el lienzo aprobado; (4) introducir componentes compartidos (`BrandLogo`, `Mascot`, `PaymentStatusBadge`, `Card`) y pruebas que hacen verificables contraste, uso de la mascota y marca. Detalle técnico en [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 5 `strict`, React 19, Next.js 16 App Router

**Primary Dependencies**: Tailwind CSS 4 + shadcn/ui (tokens en `src/app/globals.css`), `next/font/google` (Nunito autoalojada), `lucide-react` (ya instalada). **Una dependencia nueva** en el incremento 6: `@pdf-lib/fontkit` (MIT) para incrustar Nunito en los PDF (ver research R12).

**Storage**: N/A (sin cambios de esquema ni migraciones)

**Testing**: Vitest (unit: contraste, uso de mascota, marca de correos, `isActive`), Playwright + axe (`desktop` y `mobile`)

**Target Platform**: navegadores modernos de escritorio y móvil; servido en Cloudflare Workers vía OpenNext

**Project Type**: aplicación web (Next.js monorepo único, `src/`)

**Performance Goals**: sin regresión perceptible en primera visualización (SC-008); fuente con `display: swap` y métricas de reserva; imágenes con tamaño explícito (CLS 0)

**Constraints**: WCAG 2.1 AA; usable a 390 px sin scroll horizontal; mismos pasos en flujos críticos; ningún cambio en API, BD ni colas; en PDF y correos solo cambia la presentación (mismos datos, mismos textos legales, mismos asuntos salvo los reescritos en el lienzo)

**Scale/Scope**: ~25 páginas en `src/app`, ~20 componentes `ui/*`, todas las rutas tienen tablero en el lienzo (página App, Acceso, Móvil), más 5 plantillas de PDF y 8 correos (página Documentos generados)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Evaluación | Estado |
|---|---|---|
| **I. Calidad de código** | Tipado estricto en los componentes nuevos; Biome en CI; sin código muerto: se eliminan `.dark`, `AppNav` sustituido y SVG de ejemplo de Next. La única lógica nueva (cálculo de contraste en test, `isActive` movida a `src/lib/navigation.ts`) tiene pruebas unitarias. No hay lógica de negocio nueva. | ✅ |
| **II. Escalabilidad** | Solo presentación; sin estado en servidor, sin consultas nuevas. Los indicadores y la tabla siguen usando los endpoints paginados existentes. | ✅ |
| **III. Seguridad** | Sin endpoints, entradas ni secretos nuevos. Fuente autoalojada (sin petición a terceros en tiempo de ejecución). Recursos de marca públicos y estáticos. Permisos de gestoría intactos (oculta acciones de escritura; el servidor sigue devolviendo 403). | ✅ |
| **IV. Eficiencia de costes** | Coste incremental 0 € a volumen actual y a 10x (estáticos en Cloudflare, sin optimizador de imágenes de pago). Se excluyen los recursos estáticos del middleware de edge para no generar invocaciones. | ✅ |
| **V. Experiencia UI/UX** | Es el objetivo de la feature: sistema de diseño único (FR-001/002), WCAG 2.1 AA verificado con axe + prueba de contraste, responsive probado en `desktop` y `mobile`, mismos pasos en crear/emitir factura (SC-004), errores accionables sin cambios. Dos valores del lienzo se ajustan por contraste (research R10b). | ✅ |
| Restricciones adicionales | UI en español, código en inglés; sin migraciones; auditoría de documentos intacta. | ✅ |

**Post-design re-check (Phase 1)**: sin violaciones. Complexity Tracking vacío.

## Project Structure

### Documentation (this feature)

```text
specs/003-factum-brand-ui/
├── plan.md              # Este fichero
├── research.md          # Phase 0: decisiones R0–R11
├── data-model.md        # Phase 1: tokens, estados de cobro visuales, recursos de marca
├── quickstart.md        # Phase 1: guía de validación
├── contracts/
│   └── ui-components.md # Phase 1: interfaz de componentes compartidos
├── checklists/
│   └── requirements.md  # Calidad de la spec
└── tasks.md             # Phase 2 (/speckit-tasks, no creado aquí)
```

### Source Code (repository root)

```text
public/brand/
├── factum-logo.webp            # nuevo
├── factum-mark.webp            # nuevo
└── factum-mascot.webp          # nuevo

src/
├── app/
│   ├── globals.css             # tokens de marca; sin .dark
│   ├── layout.tsx              # Nunito, metadata con BRAND_NAME
│   ├── icon.png, apple-icon.png# nuevos (favicon.ico de Next eliminado)
│   ├── page.tsx                # landing: marca y nombre
│   ├── (app)/layout.tsx        # shell: AppSidebar + AppTopbar + MobileNav
│   ├── (app)/onboarding/       # usa wizard reestilizado
│   ├── (auth)/*                # vía auth-form
│   ├── advisor/accept/page.tsx # marca
│   └── d/[token]/page.tsx      # marca discreta
├── components/
│   ├── brand/                  # nuevo: brand-logo.tsx, mascot.tsx
│   ├── navigation/             # app-sidebar.tsx, app-topbar.tsx, mobile-nav.tsx (nuevos); app-nav.tsx eliminado
│   ├── ui/                     # button, badge, input, select, textarea, combobox, table, field, dialog (tokens/tamaños); card.tsx nuevo
│   ├── documents/              # payment-status-badge.tsx nuevo; editor/* reestilizado
│   ├── dashboard/              # dashboard-view, simple-home, pro-dashboard, pro-charts
│   ├── onboarding/             # onboarding-wizard.tsx
│   ├── onboarding-banner.tsx   # tarjeta de primeros pasos
│   ├── plan/                   # plan-indicator (tarjeta de plan), feature-upsell (nombre)
│   ├── auth/auth-form.tsx
│   └── clients/, recurring/, exports/, reconciliation/, settings/  # solo PaymentStatusBadge y tokens
├── lib/
│   ├── brand.ts                # nuevo: BRAND_NAME, BRAND_TAGLINE, BRAND_TOKENS
│   ├── navigation.ts           # + isActive (pura)
│   └── auth.ts                 # appName = BRAND_NAME
├── services/email/templates/layout.ts  # EMAIL_BRAND = BRAND_NAME
└── middleware.ts               # matcher excluye brand/, icon.png, apple-icon.png

tests/
├── unit/
│   ├── brand-contrast.test.ts  # nuevo
│   ├── mascot-usage.test.ts    # nuevo
│   ├── navigation.test.ts      # + isActive
│   └── email-branding.test.ts  # «FACTUM»
└── e2e/
    ├── brand-ui.spec.ts        # nuevo: marca, axe y no-overflow en pantallas clave
    └── *.spec.ts               # selectores ajustados solo si dependían de texto/rol cambiado
```

**Structure Decision**: proyecto web único existente; todo el trabajo está en `src/app`, `src/components`, `src/lib/brand.ts` y `public/brand`. No se tocan `src/db/`, `src/app/api/` ni `src/workers/`. Desde el incremento 6 se modifican `src/services/pdf/render.ts` y `template.ts` (solo dibujo) y `src/services/email/templates/*` (solo HTML/texto).

## Entrega por incrementos

Cada incremento deja la app desplegable y corresponde a una historia de la spec:

1. **Base de marca (US1, P1)**: `brand.ts`, tokens en `globals.css`, Nunito, radios, `Button`/`Badge`/campos/`Card`, recursos e iconos, nombre FACTUM en todas las superficies, prueba de contraste y de marca. Las pantallas conservan su disposición pero ya se ven FACTUM.
2. **Shell y Resumen (US2, P2)**: `AppSidebar`/`AppTopbar`/`MobileNav`, `PaymentStatusBadge` en todas las vistas, Resumen con KPI y tabla del lienzo.
3. **Editor (US3, P3)**: cabecera, tarjetas, bloque de totales grafito, aviso de inmutabilidad, para todos los tipos de documento.
4. **Onboarding y mascota (US4, P4)**: `Mascot`, wizard, tarjeta de primeros pasos, estados vacíos iniciales, mensaje de primera factura; prueba de lista blanca.
5. **Auth y públicas (US5, P5)**: login/registro/recuperación con el panel de marca común, enlace público (escritorio y móvil), aceptación de gestoría, landing.
6. **PDF (US6, P6)**: nueva maquetación A4 en `src/services/pdf/render.ts` según el componente «Documento A4» del lienzo, para los cinco tipos; Nunito incrustada con fontkit (Helvetica de reserva); prueba de paridad de contenido (SC-009) que extrae el texto del PDF antes y después.
7. **Correos (US6, P6)**: plantilla común en `layout.ts` (600 px, tablas y estilos en línea) según el componente «Correo»; ocho variantes del lienzo; prueba de que cada plantilla tiene un solo botón principal, pie de marca y texto alternativo en el logo.

El tablero «Sistema visual» del lienzo ya recoge los dos valores ajustados por accesibilidad (borde de campos y foco).

## Riesgos

| Riesgo | Mitigación |
|---|---|
| Subir botones de 32 a 44 px descuadra tablas y barras densas | Tamaño `sm` (36 px) para acciones compactas; revisión en `mobile` y `desktop` del e2e |
| Selectores e2e basados en texto («Invoice Flash», «Nuevo») | Buscar y ajustar en el incremento correspondiente; preferir roles accesibles |
| Arte del logo raster (extraído del PDF) pierde nitidez en pantallas densas | Tamaños de uso ≤ mitad de la resolución del fichero; sustituir por SVG cuando la marca lo entregue |
| Diferencias del lienzo con pantallas no diseñadas | Solo heredan tokens y componentes; cualquier rediseño adicional se especifica aparte |
| La maquetación nueva del PDF pierde o reordena un dato fiscal | Prueba de paridad de texto (SC-009) sobre los cinco tipos y un documento de varias páginas |
| Peso del PDF al incrustar Nunito | Subconjunto de glifos con fontkit; si el PDF supera 2× el tamaño actual, se usa Helvetica |
| Clientes de correo que ignoran CSS moderno | Maquetación con tablas y estilos en línea; botón como enlace con fondo sólido; revisión en buzones de prueba (SC-010) |

## Complexity Tracking

Sin violaciones de la constitución que justificar.
