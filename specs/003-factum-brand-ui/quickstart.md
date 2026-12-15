# Quickstart: validar la interfaz FACTUM

**Date**: 2026-12-15 | **Plan**: [plan.md](./plan.md) | **Spec**: [spec.md](./spec.md)

Guía de validación de extremo a extremo. Los valores esperados están en [data-model.md](./data-model.md) y la interfaz de componentes en [contracts/ui-components.md](./contracts/ui-components.md). Referencia visual: lienzo «FACTUM · rediseño de interfaz».

## Prerrequisitos

Entorno local de la feature 002 funcionando (ver [../002-factum-improvements/quickstart.md](../002-factum-improvements/quickstart.md)): base de datos con migraciones y semilla, variables de entorno locales.

```bash
pnpm install
```

```bash
pnpm db:seed
```

## 1. Comprobaciones estáticas y unitarias

```bash
pnpm lint
```

```bash
pnpm typecheck
```

```bash
pnpm test
```

Esperado, además de lo existente:
- `brand-contrast.test.ts`: todos los pares de texto ≥ 4,5:1, bordes de control y foco ≥ 3:1; los tokens de `src/lib/brand.ts` coinciden con `globals.css`.
- `mascot-usage.test.ts`: la mascota solo se importa desde la lista blanca.
- `email-branding.test.ts`: los correos dicen «FACTUM» y nunca «Invoice Flash».
- Prueba de `isActive` (navegación) en verde.

## 2. End-to-end (desktop y móvil)

```bash
pnpm test:e2e
```

Esperado:
- axe sin infracciones graves ni críticas en Resumen, editor de factura, onboarding, login y enlace público (`/d/[token]`), en `desktop` y `mobile` (SC-002).
- En `mobile`, sin desplazamiento horizontal de página en esas pantallas (SC-005).
- Ninguna ruta principal muestra «Invoice Flash» (SC-001).
- `first-invoice.spec.ts` pasa con el mismo número de pasos (SC-004).

## 3. Revisión manual frente al lienzo (SC-003, SC-006)

```bash
pnpm dev
```

1. **Login** (`/login`): logo completo, tarjeta blanca sobre marfil, botón turquesa con texto grafito, foco visible con contorno turquesa oscuro.
2. **Registro → onboarding**: lema «Tú a lo tuyo. FACTUM al resto.», 5 pasos con estado en texto + icono, mascota con bocadillo. «Saltar por ahora» se comporta como antes.
3. **Resumen** (`/dashboard`) con datos de semilla en los cuatro estados de cobro:
   - Barra lateral: logo, «Nueva factura» (y menú de otros documentos si el plan los tiene), navegación con activo resaltado, tarjeta de plan.
   - Tarjeta de primeros pasos con mascota mientras el onboarding no esté completo; desaparece al completarlo.
   - KPI Cobrado / Pendiente / Vencido; Vencido en bloque grafito con enlace a recordatorio.
   - Tabla con chips Pagada, Pendiente, Parcial, Vencida; ninguna mascota en esta zona.
4. **Nueva factura** (`/documents/new?type=invoice`): cabecera con volver, estado de guardado, vista previa y «Emitir factura» turquesa; tarjetas de cliente, conceptos y notas; bloque grafito de totales con cifras tabulares; aviso de inmutabilidad. Emitir y comprobar que totales y numeración son idénticos a antes.
5. **Gestoría** (usuario con rol `advisor`): sin «Nueva factura» ni «Mejorar a Pro»; etiqueta «Gestoría · solo lectura».
6. **Móvil** (DevTools, 390 px): menú en diálogo accesible (Tab, Escape), KPI apilados, tabla con scroll propio.
7. **Resto de pantallas** (clientes, productos, ajustes, recurrentes, conciliación, exportaciones, facturación): mismos tokens y componentes, sin estilos ajenos.
8. **Pestaña del navegador**: título «… · FACTUM» e icono del símbolo.

## 4. Fuera de alcance (no debe cambiar)

- PDF de factura: mismo aspecto y metadatos (`pdf-template.test.ts` sin cambios).
- API, base de datos y colas: `git diff` de la feature no toca `src/db/`, `src/app/api/` ni `src/workers/`.

## 5. Resultado de la verificación (implementación)

| Comprobación | Resultado |
|---|---|
| `pnpm lint` | OK (1 aviso previo en `src/worker-entry.ts`, ajeno a la feature) |
| `pnpm typecheck` | OK, 0 errores |
| `pnpm test` (unit + integración) | OK, 492 pruebas; incluye contraste AA de tokens, paridad CSS↔`brand.ts`, uso de mascota, paridad de contenido del PDF y plantilla de correo |
| PDF y correos | Muestras renderizadas y revisadas: mismo texto e importes que la versión anterior (fixture `content-parity.approved.json`) |
| `pnpm test:e2e` (axe, móvil, flujos) | **Pendiente**: requiere Postgres, proxy HTTP de Neon y build de vista previa de Workers; no disponible en el entorno de implementación. Debe pasar en CI antes de fusionar. Selectores adaptados a la barra lateral (T048) |
| Alcance | El diff no toca `src/db/` ni `src/app/api/`; en `src/workers/` solo cambia el nombre visible «Invoice Flash» → «FACTUM» en el aviso por correo |
| Revisión manual (§3) | Pendiente de hacer en `pnpm dev` con datos de semilla |

Nota: el PDF sí cambia de aspecto por decisión del plan (US6); el contenido se mantiene, así que el punto «PDF … sin cambios» de §4 se refiere ahora solo al contenido.
