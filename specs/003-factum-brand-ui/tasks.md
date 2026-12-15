---
description: "Task list for 003-factum-brand-ui"
---

# Tasks: Interfaz FACTUM según el brand book

**Input**: Design documents from `specs/003-factum-brand-ui/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ui-components.md, quickstart.md

**Visual reference**: lienzo https://claude.ai/artifact/TYegKGHwbVe75qt9gSu27z (páginas App, Acceso, Documentos generados, Móvil, Sistema).

**Tests**: incluidas, porque el plan (R10, R12, R13) y los criterios SC-001, SC-002, SC-005, SC-006, SC-009 las exigen.

**Organization**: agrupadas por historia de usuario (US1–US6) para entregar por incrementos, como en plan.md.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: paralelizable (ficheros distintos, sin dependencias pendientes)
- **[Story]**: historia de usuario de spec.md

---

## Phase 1: Setup

**Purpose**: recursos y constantes que todo lo demás usa.

- [x] T001 [P] Copy brand art into `public/brand/factum-logo.webp`, `public/brand/factum-mark.webp`, `public/brand/factum-mascot.webp` (from the canvas assets) and delete unused Next sample SVGs in `public/` (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`) if nothing references them
- [x] T002 [P] Generate `src/app/icon.png` (512 px) and `src/app/apple-icon.png` (180 px) from the mark and delete `src/app/favicon.ico`
- [x] T003 [P] Create `src/lib/brand.ts` with `BRAND_NAME`, `BRAND_TAGLINE`, `BRAND_TOKENS` (CSS variable values, `textPairs`, `controlPairs`, status chip colours from data-model.md §1–§2) and a pure `contrastRatio(hexA, hexB)` helper
- [x] T004 Exclude `brand/`, `icon.png` and `apple-icon.png` from the matcher in `src/middleware.ts` (R4)

---

## Phase 2: Foundational (blocking)

**Purpose**: tokens, tipografía y componentes base que heredan todas las pantallas.

- [x] T005 Replace token values in `src/app/globals.css` `:root` with the brand palette (data-model §1), add `--brand-ink`, `--brand-soft`, `--brand-ink-on-dark`, `--surface-sunken`, set `--radius: 0.75rem`, remove the `.dark` block and `@custom-variant dark` (R1, R2), map `--font-sans`/`--font-heading` to Nunito and add a global focus-visible style (2 px `--ring` + `--brand-soft` halo)
- [x] T006 Load Nunito (`latin`, `latin-ext`, `display: swap`) with `next/font/google` in `src/app/layout.tsx`, keep Geist Mono, set metadata title template `%s · FACTUM` and description from `BRAND_TAGLINE` (R3, R9)
- [x] T007 [P] Update `src/components/ui/button.tsx` variants and sizes per contracts (`default`/`lg` 44 px, `sm` 36 px, `icon` 44, `icon-sm` 36; default turquoise with `#1B1F27` text, secondary graphite, outline white with `--input` border, destructive white/red, link `--brand-ink`)
- [x] T008 [P] Add `success`, `warning`, `info`, `danger`, `neutral` variants to `src/components/ui/badge.tsx` (24 px high, 13 px/800)
- [x] T009 [P] Create `src/components/ui/card.tsx` (`tone: surface | graphite`, `padding: md | lg`, `rounded-2xl`)
- [x] T010 [P] Restyle form controls to 44 px, `--input` border and `--surface-sunken` fill in `src/components/ui/input.tsx`, `src/components/ui/textarea.tsx`, `src/components/ui/select.tsx`, `src/components/ui/combobox.tsx`
- [x] T011 [P] Create `src/components/brand/brand-logo.tsx` (`variant`, `withName`, `size`, `href`) per contracts
- [x] T012 [P] Create `src/components/brand/mascot.tsx` (`size`, `speech`, decorative image) per contracts
- [x] T013 [P] Create `src/components/documents/payment-status-badge.tsx` mapping `paid|pending|partial|overdue|draft` to label + badge variant (data-model §2)
- [x] T014 [P] Unit test `tests/unit/brand-contrast.test.ts`: every `BRAND_TOKENS.textPairs` ≥ 4.5:1 (3:1 large), every control/focus pair ≥ 3:1, `--primary` never used as text on light, and `globals.css` `:root` values equal `BRAND_TOKENS`
- [x] T015 [P] Unit test `tests/unit/mascot-usage.test.ts`: scan `src/` and fail if `brand/mascot` is imported outside the allow-list (onboarding wizard, onboarding banner, initial empty states, payment success, landing)

**Checkpoint**: la app compila con la nueva paleta y tipografía; las pantallas existentes ya se ven en tonos FACTUM.

---

## Phase 3: User Story 1 — Identidad FACTUM en toda la app (P1) 🎯 MVP

**Goal**: nombre, logo, colores y chips de marca en todas las superficies.

**Independent Test**: recorrer las rutas principales; no aparece «Invoice Flash», los chips de cobro son los del lienzo y el contraste pasa axe.

- [x] T016 [US1] Replace every visible «Invoice Flash»/«Factum» product name with `BRAND_NAME` in `src/app/page.tsx`, `src/app/(app)/layout.tsx`, `src/components/auth/auth-form.tsx`, `src/app/advisor/**`, `src/app/d/[token]/page.tsx`, `src/components/plan/feature-upsell.tsx`, `src/lib/auth.ts` (`appName`) and `src/services/email/templates/layout.ts` (`EMAIL_BRAND`)
- [x] T017 [US1] Update `tests/unit/email-branding.test.ts` to expect «FACTUM»
- [x] T018 [US1] Replace local status→Badge maps with `PaymentStatusBadge` in `src/components/dashboard/dashboard-view.tsx`, `src/components/dashboard/simple-home.tsx`, `src/components/dashboard/pro-dashboard.tsx`, `src/components/documents/document-list.tsx`, `src/components/documents/document-detail.tsx`, `src/components/clients/client-detail.tsx`
- [x] T019 [P] [US1] Use brand tokens (no hard-coded greys) and `Card` in `src/components/recurring/*`, `src/components/exports/*`, `src/components/reconciliation/*`, `src/components/catalog/*`, `src/components/settings/*`
- [x] T020 [US1] Add `tests/e2e/brand-ui.spec.ts`: main routes contain «FACTUM», never «Invoice Flash», pass axe WCAG 2.1 AA and have no horizontal overflow on the `mobile` project

**Checkpoint**: MVP — toda la app luce FACTUM con chips y contraste correctos.

---

## Phase 4: User Story 2 — Navegación y panel de cobros (P2)

**Goal**: barra lateral del lienzo, barra superior y Resumen con KPI y vencido en grafito.

**Independent Test**: abrir el Resumen con facturas en los cuatro estados y compararlo con el tablero «Resumen».

- [x] T021 [P] [US2] Move `isActive` into `src/lib/navigation.ts` as a pure function and extend `tests/unit/navigation.test.ts`
- [x] T022 [US2] Create `src/components/navigation/app-sidebar.tsx` (logo, «Nueva factura» + «Otros documentos» menu, primary links, «Más» section, plan card; hides write actions when `readOnly`)
- [x] T023 [US2] Create `src/components/navigation/mobile-nav.tsx` (menu button with `aria-expanded`, side dialog with focus trap, closes on Escape/route change)
- [x] T024 [US2] Create `src/components/navigation/app-topbar.tsx` (breadcrumb «FACTUM / empresa», `CompanySwitcher`, `NotificationBell`, `MobileNav` under 1024 px)
- [x] T025 [US2] Rewrite the shell in `src/app/(app)/layout.tsx` to use sidebar + topbar and delete `src/components/navigation/app-nav.tsx`
- [x] T026 [US2] Restyle `src/components/plan/plan-indicator.tsx` as the sidebar plan card («n de m facturas este mes» + bar + upsell link)
- [x] T027 [US2] Restyle `src/components/dashboard/dashboard-view.tsx` per the «Resumen» board: KPI cards (cobrado, pendiente, vencido in graphite with reminder link), filters and table
- [x] T028 [P] [US2] Restyle `src/components/dashboard/simple-home.tsx` per «Inicio · interfaz sencilla» and `src/components/dashboard/pro-dashboard.tsx` + `pro-charts.tsx` per «Resumen · panel Pro» (chart colours from `--chart-*`)

---

## Phase 5: User Story 3 — Editor de documento (P3)

**Goal**: editor con cabecera de acciones, secciones en tarjetas y bloque grafito de total.

**Independent Test**: crear y emitir una factura con el mismo número de pasos; comparar con «Nueva factura».

- [x] T029 [US3] Restyle `src/components/documents/editor/invoice-editor.tsx`: sticky header (back, title, «borrador · el número se asigna al emitir», save state, preview, issue), section cards and right column with graphite «Total a cobrar» block and immutability notice
- [x] T030 [P] [US3] Restyle `src/components/documents/editor/invoice-lines.tsx`, `client-picker.tsx`, `catalog-picker.tsx` to the canvas line table and inputs
- [x] T031 [US3] Restyle `src/components/documents/document-detail.tsx` per «Detalle de documento» (header actions, snapshot cards, graphite payment card, share link card, history)
- [x] T032 [P] [US3] Restyle `src/components/documents/document-list.tsx` per «Documentos» (type tabs, status tabs, filters, row actions menu)

---

## Phase 6: User Story 4 — Bienvenida y primeros pasos con la mascota (P4)

**Goal**: onboarding con lema, pasos y mascota; tarjeta de primeros pasos en el Resumen.

**Independent Test**: cuenta nueva → wizard con mascota; Resumen con tarjeta «n de 5»; ninguna vista con importes muestra la mascota.

- [x] T033 [US4] Restyle `src/components/onboarding/onboarding-wizard.tsx` per «Bienvenida» (tagline headline, step list with done/current/pending not only by colour, mascot with speech bubble)
- [x] T034 [US4] Restyle `src/components/onboarding-banner.tsx` as the compact first-steps card with mascot, progress bar and «Continuar»
- [x] T035 [P] [US4] Add initial empty states (no documents / clients / products) with `Mascot` and a primary action in `src/components/documents/document-list.tsx`, `src/components/clients/client-list.tsx`, `src/components/catalog/catalog-list.tsx`; filtered-empty states stay without mascot

---

## Phase 7: User Story 5 — Acceso y pantallas públicas (P5)

**Goal**: login, registro, recuperación, invitación de gestoría, enlace público y landing con la marca.

**Independent Test**: recorrer las pantallas públicas; marca correcta, contraste AA y emisor prioritario en el enlace público.

- [x] T036 [P] [US5] Create `src/components/auth/auth-aside.tsx` (graphite brand panel: eyebrow, title, text, three values) and use it in `src/components/auth/auth-form.tsx` for login, register, forgot and reset password with per-page copy from the canvas
- [x] T037 [P] [US5] Restyle `src/components/advisor/accept-invitation.tsx` per «Invitación de gestoría»
- [x] T038 [P] [US5] Restyle `src/app/d/[token]/page.tsx` per «Enlace público» (issuer header, document, graphite summary card, how-to-pay card with copy IBAN, discreet «Enviado con FACTUM»; stacked on mobile)
- [x] T039 [P] [US5] Rebuild `src/app/page.tsx` landing per «Página de inicio» (hero with mascot, values, three steps, plans with prices read from plan config, FAQ, footer)
- [x] T040 [P] [US5] Restyle `src/components/oauth/consent-form.tsx` per «Conectar asistente de IA»

---

## Phase 8: User Story 6 — PDF y correos (P6)

**Goal**: plantilla A4 y plantilla de correo del lienzo, mismo contenido que hoy.

**Independent Test**: generar los cinco tipos de PDF y los ocho correos; el texto extraído contiene los mismos datos que antes.

- [x] T041 [US6] Add a content-parity unit test in `tests/unit/pdf-template.test.ts` that renders each document type and checks every field/legal text present today is still extracted (SC-009); update the producer expectation to «FACTUM»
- [x] T042 [US6] Add dependency `@pdf-lib/fontkit` with pnpm and vendor Nunito TTF (Regular, Bold, ExtraBold) under `src/services/pdf/fonts/` with the OFL licence
- [x] T043 [US6] Redraw `src/services/pdf/render.ts` per the «Documento A4» board (turquoise top band, issuer block with logo or initials badge, type + number, emisor/cliente, three key-data cells by type, line table with graphite rule, totals with graphite total, payment box, notes, footer «Página x de y»; compact header on extra pages), embedding Nunito with subset and falling back to Helvetica
- [ ] T044 [US6] Rewrite `src/services/email/templates/layout.ts` as the 600 px table layout of the «Correo» board (issuer or FACTUM header, context chip, heading, summary rows, single primary button, footer) with inline styles
- [ ] T045 [P] [US6] Adapt `src/services/email/templates/document.ts`, `reminder.ts`, `auth.ts`, `advisor.ts`, `billing.ts` to the new layout parts with the canvas copy, keeping subjects unless the canvas rewrites them
- [ ] T046 [P] [US6] Unit test `tests/unit/email-layout.test.ts`: each template renders one primary button, a brand footer and alt text on the logo

---

## Phase 9: Polish & cross-cutting

- [ ] T047 Run `pnpm lint`, `pnpm typecheck`, `pnpm test` and fix findings
- [ ] T048 [P] Adjust e2e selectors that depended on old text/roles in `tests/e2e/*.spec.ts` (keep existing `data-testid`)
- [ ] T049 Walk through `specs/003-factum-brand-ui/quickstart.md` and record results

---

## Dependencies & execution order

- Setup (T001–T004) → Foundational (T005–T015) → user stories.
- US1 (MVP) first; US2–US5 depend only on Foundational and can then proceed in parallel; US6 depends on T003 (tokens) only.
- Inside US2: T021 → T022/T023 → T024 → T025.
- Inside US6: T041 before T043 (parity guard), T042 before T043, T044 before T045/T046.

## Parallel examples

- Foundational: T007, T008, T009, T010, T011, T012, T013, T014, T015 together after T005.
- US5: T036–T040 touch different files and can run together.

## Implementation strategy

1. MVP: Phases 1–3 (identity everywhere) and deploy.
2. Increments in plan order: US2 → US3 → US4 → US5 → US6, each deployable.
3. Polish at the end of every increment (lint, types, unit tests).
