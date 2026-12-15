# Research: Interfaz FACTUM según el brand book

**Date**: 2026-12-15 | **Plan**: [plan.md](./plan.md) | **Spec**: [spec.md](./spec.md)

**Contexto de entrada**: el stack de [../001-invoice-flash/research.md](../001-invoice-flash/research.md) y [../002-factum-improvements/research.md](../002-factum-improvements/research.md) no cambia. Esta feature es solo de presentación: ninguna decisión toca base de datos, API, colas ni lógica de `src/lib/*` salvo constantes de marca. Referencia visual: lienzo «FACTUM · rediseño de interfaz» (tableros Resumen, Bienvenida, Nueva factura y Sistema visual).

---

## R0. Auditoría de la interfaz actual

| Área | Hallazgo en el código | Consecuencia para el plan |
|---|---|---|
| Tokens | `src/app/globals.css` define las variables shadcn por defecto en `oklch` neutros (`--primary` casi negro, `--radius: 0.625rem`) y un bloque `.dark` que nada activa (no hay `ThemeProvider`; `sonner.tsx` llama a `useTheme` sin proveedor y cae en claro). | Cambiar los **valores** de las variables existentes a la paleta de marca y añadir variables nuevas; los componentes shadcn heredan el cambio sin tocarse uno a uno (R1). Eliminar `.dark` (R2). |
| Tipografía | `src/app/layout.tsx` carga Geist y Geist Mono con `next/font/google`; `--font-sans` apunta a una variable que no se define (`--font-sans: var(--font-sans)`), así que el texto cae en la fuente del sistema. | Cargar Nunito con `next/font` y conectar `--font-sans` correctamente (R3). |
| Shell | `src/app/(app)/layout.tsx` pinta una cabecera horizontal con «Invoice Flash», selector de empresa, plan/uso, campana y `AppNav` (enlaces en fila con desplazamiento horizontal + menú «Más» + botón «Nuevo ▾» con los tipos creables). | Sustituir por barra lateral + barra superior de contenido, reutilizando `buildNavigation` y los mismos componentes (R5). |
| Botones | `button.tsx`: tamaño `default` de 32 px (`h-8`), radio `rounded-lg` derivado de `--radius`. | Ajustar tamaños y radio en la variante, no en cada uso (R6). |
| Estados de cobro | Cada vista mapea estado → `Badge` por su cuenta (`dashboard-view.tsx` usa `default`/`outline`/`destructive`; también `simple-home`, `pro-dashboard`, `client-detail`, `recurring-*`, `exports/*`, `reconciliation/*`). | Un único `PaymentStatusBadge` con variantes semánticas nuevas en `badge.tsx` (R7). |
| Nombre | «Invoice Flash» en `layout.tsx` (metadata), `(app)/layout.tsx`, `page.tsx`, `auth-form.tsx`, `advisor/accept/page.tsx`, `d/[token]/page.tsx`, metadatos del PDF. Correos y `lib/auth.ts` ya dicen «Factum» (feature 002). | Constante única `BRAND_NAME = "FACTUM"` (R9). |
| Onboarding | `onboarding-wizard.tsx` (5 pasos de `ONBOARDING_STEPS`) y `onboarding-banner.tsx` (banner reanudable con «Paso n de m» y descartar). | Restyling + mascota; sin cambiar pasos ni API `PATCH /company/onboarding` (R8). |
| Recursos | `public/` solo tiene los SVG de ejemplo de Next; `src/app/favicon.ico` es el de Next. | Añadir recursos de marca y sustituir icono (R4). |
| Pruebas | Playwright con proyectos `desktop` y `mobile` (Pixel 7) y axe en varios specs (`helpers.ts`); unit test `email-branding.test.ts` exige «Factum» en correos; `pdf-template.test.ts` exige productor «Invoice Flash». | Ampliar axe a las pantallas rediseñadas, ajustar aserciones de marca (R10). |

## R1. Tokens: valores de marca sobre las variables existentes

- **Decision**: mantener la arquitectura de shadcn (variables CSS en `:root` expuestas a Tailwind con `@theme inline`) y **cambiar sus valores**: `--background` Marfil, `--card`/`--popover` Blanco, `--foreground` Grafito, `--primary` Turquesa con `--primary-foreground` Grafito, `--ring` Turquesa, `--destructive` rojo AA, `--border`/`--input` neutros cálidos, `--muted`/`--muted-foreground` cálidos con contraste AA. Añadir variables propias de marca: `--brand-ink` (turquesa texto `#0B7468`), `--brand-soft` (`#DDF4F0`), `--brand-graphite`, `--surface-sunken` (`#FBFAF7`, fondo de campos) y los pares de estado (`--status-*-bg` / `--status-*-fg`). Lista completa y contrastes en [data-model.md](./data-model.md).
- **Rationale**: un solo punto de verdad cumple «consistencia visual» (Principio V) y FR-002; todos los componentes `ui/*` ya leen estas variables, así que el 80 % del cambio es un fichero. Se usan hex (Tailwind 4 los acepta en variables) para que coincidan literalmente con el brand book.
- **Alternatives considered**: tema nuevo paralelo (`--factum-*`) y reescribir clases en cada componente — duplica el sistema; paleta Tailwind personalizada (`teal-500`…) — no garantiza los hex exactos ni el contraste.

## R2. Solo tema claro

- **Decision**: eliminar el bloque `.dark` y la directiva `@custom-variant dark` de `globals.css`. Las clases `dark:` que traen los componentes shadcn generados quedan inertes; no se tocan para no divergir del generador.
- **Rationale**: el brand book no define versión oscura (supuesto de la spec) y hoy nada activa `.dark`: es código muerto (Principio I).
- **Alternatives considered**: mantener un tema oscuro derivado — sin referencia de marca y duplica la verificación de contraste.

## R3. Tipografía Nunito con `next/font`

- **Decision**: `Nunito` de `next/font/google` con `subsets: ["latin", "latin-ext"]`, eje de peso variable (cubre 400–900), `display: "swap"`, expuesta como `--font-nunito` y asignada a `--font-sans` y `--font-heading` en `@theme inline`. Geist Mono se mantiene para los 2 usos de `font-mono`. Cifras monetarias con la utilidad `tabular-nums` (ya disponible en Tailwind).
- **Rationale**: `next/font` autoaloja la fuente en el build (sin petición a Google en tiempo de ejecución: privacidad y CSP) y genera métricas de reserva que evitan saltos de maquetación (edge case «fuente no disponible»). `latin-ext` cubre «ñ», tildes y «€».
- **Alternatives considered**: cargar Google Fonts por `<link>` — petición de terceros y FOUT; tipografía del sistema — no cumple FR-003.

## R4. Recursos de marca

- **Decision**: guardar en `public/brand/` `factum-logo.webp` (símbolo + wordmark), `factum-mark.webp` (símbolo) y `factum-mascot.webp` (mascota con transparencia), extraídos del PDF del brand book (ya recortados y con fondo transparente en el lienzo). Generar `src/app/icon.png` (512 px) y `src/app/apple-icon.png` (180 px) desde el símbolo y retirar `favicon.ico` de Next. Componentes `BrandLogo` (variantes `full` y `mark`, con el nombre en texto accesible) y `Mascot` (decorativa, `alt=""`). Uso de `<img>` con `width`/`height` explícitos (evita CLS) en lugar de `next/image`, porque el proyecto no tiene optimizador de imágenes configurado en Cloudflare; ficheros < 40 KB cada uno.
- **Rationale**: FR-009/FR-010 con el arte real; WebP con alfa es compatible con todos los navegadores objetivo. Los SVG de ejemplo de Next (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`) se borran si no se usan (Principio I).
- **Alternatives considered**: redibujar el logo en SVG — sería una reinterpretación no aprobada; se sustituirá cuando la marca entregue vectoriales (supuesto de la spec). `next/image` — requiere loader de Cloudflare Images (coste) sin beneficio para 3 imágenes pequeñas.
- **Middleware**: añadir `brand/`, `icon.png` y `apple-icon.png` a las exclusiones del `matcher` de `src/middleware.ts` para no invocar el middleware de edge en recursos estáticos (Principio IV).

## R5. Shell: barra lateral responsive

- **Decision**: nuevo `AppSidebar` (cliente) + `AppTopbar` en `src/components/navigation/`, alimentados por el mismo objeto `Navigation` de `buildNavigation` (sin cambiar `src/lib/navigation.ts`).
  - **Escritorio (≥ 1024 px)**: `aside` de 264 px fijo a la izquierda (no `sticky` dentro de un contenedor con scroll propio; ocupa la altura de la ventana con `position: sticky; top: 0; h-dvh`), con logo, botón «Nueva factura», enlaces `primary` con icono, grupo `more` desplegado como sección «Más» (ya no menú oculto), y al pie la tarjeta de plan (`PlanIndicator` reestilizado; para gestoría, la etiqueta «Gestoría · solo lectura»).
  - **Móvil/tablet (< 1024 px)**: barra superior con símbolo, botón de menú (`aria-label="Abrir menú"`) que abre la misma navegación en un `Dialog` lateral (componente `ui/dialog` existente, foco atrapado, cierre con Escape y al navegar).
  - **Barra superior de contenido**: migas «FACTUM / empresa», `CompanySwitcher`, `NotificationBell`.
  - **«Nueva factura»**: botón primario que enlaza a `/documents/new?type=invoice`; si `newDocumentTypes` tiene más de un tipo, un botón de menú contiguo («Otros documentos», `aria-haspopup`) ofrece el resto, igual que el actual «Nuevo ▾». Oculto para gestoría.
  - Iconos: `lucide-react` (ya dependencia) con `aria-hidden`.
- **Rationale**: coincide con el tablero Resumen, mantiene exactamente las entradas de navegación por plan/rol (FR-011, FR-023) y no añade dependencias.
- **Alternatives considered**: componente `Sidebar` de shadcn — añade bastante código y estado propio para un menú de ~10 enlaces; mantener nav horizontal — no cumple el diseño aprobado.

## R6. Botones, campos y tarjetas

- **Decision**: en `button.tsx`, `default` y `lg` → 44 px (`h-11`, `px-5`, `font-extrabold`), `sm` → 36 px (solo acciones compactas, FR-004), radio 12 px (`--radius: 0.75rem`, así `rounded-lg` = 12 px y `rounded-2xl` = 1,8 × 12 ≈ 22 px para tarjetas, sin tocar la escala de `@theme`); variantes: `default` turquesa/grafito, `secondary` → grafito/marfil, `outline` blanco con borde cálido, `destructive` borde y texto rojo, `link` en `--brand-ink`. `input.tsx`, `select.tsx`, `textarea.tsx`, `combobox.tsx`: 44 px, fondo `--surface-sunken`, foco borde turquesa + halo `--brand-soft` (FR-007). Tarjetas: utilidad `rounded-[22px] bg-card` sin borde ni sombra marcada (como el lienzo), aplicada en un componente `Card` ligero nuevo (`ui/card.tsx`) para no repetir clases.
- **Rationale**: consistencia por construcción; los cambios de altura se validan con los e2e existentes (desktop y mobile).
- **Alternatives considered**: clases sueltas por pantalla — prohibido por FR-002.

## R7. Chips de estado de cobro

- **Decision**: variantes nuevas en `badge.tsx` (`success`, `warning`, `info`, `danger`, `neutral`) con los pares de estado de la data-model; componente `PaymentStatusBadge({ status })` en `src/components/documents/payment-status-badge.tsx` con el mapa estado → (etiqueta, variante) usando las etiquetas existentes de `src/lib/documents/labels.ts` si existen, o las del dashboard. Sustituir los mapas locales en todas las vistas listadas en R0. Chips de 13 px/800, radio completo.
- **Rationale**: FR-014 (mismo chip en todas partes, texto + color). El estado sigue **derivado en consulta** (regla del proyecto): el componente solo pinta.
- **Alternatives considered**: color por clase en cada vista — es lo que causa la inconsistencia actual.

## R8. Mascota y onboarding

- **Decision**: `Mascot` solo se usa en `onboarding-wizard.tsx`, `onboarding-banner.tsx`, los estados vacíos **iniciales** (sin ningún documento / cliente / producto) y el mensaje de primera factura emitida. Se añade una prueba unitaria de guarda (`tests/unit/mascot-usage.test.ts`) que recorre `src/` y falla si `Mascot` se importa fuera de una lista blanca de ficheros (SC-006 verificable en CI). Wizard: cabecera «Tú a lo tuyo. FACTUM al resto.», lista de pasos con icono + texto de estado («Hecho», «Ahora», número) además del color, panel con mascota y bocadillo. Banner: tarjeta compacta con mascota, texto de pasos pendientes, barra de progreso (`role="progressbar"` con `aria-valuenow`), «n de m», «Continuar» y descartar (comportamiento actual).
- **Rationale**: aplica literalmente las reglas «SÍ/EVITAR» del brand book y las hace comprobables.
- **Alternatives considered**: regla de Biome personalizada — Biome no admite reglas de importación por ruta de este tipo sin plugin; la prueba es más simple.

## R9. Nombre de producto

- **Decision**: `src/lib/brand.ts` exporta `BRAND_NAME = "FACTUM"` y `BRAND_TAGLINE = "Tú a lo tuyo. FACTUM al resto."`. Se usa en `metadata` (título con plantilla `%s · FACTUM`), shell, auth, landing, enlace público, aceptación de gestoría, `feature-upsell.tsx`, `EMAIL_BRAND` de `email/templates/layout.ts` y `appName` de `lib/auth.ts`. Los metadatos internos del PDF (`setProducer` etc.) se tocan en el incremento 6, junto con su test (ver R12).
- **Rationale**: FR-008 y SC-001 en un solo lugar. El brand book escribe la marca en mayúsculas en el texto corrido («FACTUM ayuda a autónomos…»).
- **Alternatives considered**: mantener «Factum» en correos — incoherente con la UI.

## R10. Verificación

- **Decision**:
  - **Contraste**: prueba unitaria `tests/unit/brand-contrast.test.ts` que importa los pares de tokens desde `src/lib/brand.ts` (fuente de la que también se copian a CSS; ver data-model) y comprueba la razón WCAG de cada par de texto ≥ 4,5 y de cada borde de componente/foco ≥ 3.
  - **axe**: ampliar los specs de Playwright para pasar axe (reglas WCAG 2.1 AA) en Resumen, editor, onboarding, login y enlace público, en `desktop` y `mobile`.
  - **Sin desbordamiento**: en el proyecto `mobile`, aserción `document.documentElement.scrollWidth <= window.innerWidth` en esas pantallas (SC-005).
  - **Marca**: e2e que recorre las rutas principales y verifica que no aparece «Invoice Flash»; `email-branding.test.ts` pasa a exigir «FACTUM».
  - **Regresión de flujo**: `first-invoice.spec.ts` sin cambios de pasos (SC-004); solo se actualizan selectores si dependían de texto/rol modificado.
  - **Visual**: revisión manual frente al lienzo (SC-003), sin snapshots de píxeles (frágiles con fuentes).
- **Rationale**: cada criterio de éxito automatizable queda en CI; el resto es revisión del propietario.
- **Alternatives considered**: regresión visual por capturas — ruidosa y cara de mantener.

## R10b. Desviaciones del lienzo por accesibilidad

- **Decision**: dos ajustes respecto al lienzo, ambos por WCAG 1.4.11 (contraste de componentes ≥ 3:1):
  1. **Borde de campos**: el lienzo usa `#D9D4C8` (1,48:1 sobre blanco). Los campos de formulario usan `--input: #8A8577` (3,68:1); el borde suave `#E6E2D9` queda solo para separadores y tarjetas, que no son controles.
  2. **Indicador de foco**: el turquesa `#20B8A6` da 2,48:1 sobre blanco. El foco es un contorno de 2 px en turquesa texto `#0B7468` (5,66:1) más el halo `#DDF4F0` como refuerzo decorativo.
- **Rationale**: FR-007 y FR-024 prevalecen sobre la fidelidad píxel a píxel; el aspecto sigue siendo turquesa. El tablero «Sistema visual» del lienzo se actualizará con estos dos valores.

3. **Enlaces con aspecto de botón dentro de bloques grafito**: el color de enlace sobre grafito no debe heredarse en un botón principal (turquesa); el texto del botón queda siempre en `#1B1F27`. Detectado en la revisión del lienzo (landing, plan Pro).

## R12. PDF con la identidad de marca (incremento 6)

- **Decision**: mantener `pdf-lib` y dibujar la plantilla A4 del lienzo; incrustar Nunito (Regular, Bold, ExtraBold) con `@pdf-lib/fontkit` y subconjunto de glifos; colores de `src/lib/brand.ts` convertidos a RGB 0–1; la cabecera del emisor usa su logo si existe y, si no, un distintivo grafito con sus iniciales. La caché en R2 no se invalida: los PDF existentes se conservan y los nuevos salen con el diseño nuevo.
- **Rationale**: el lienzo usa Nunito en el documento; sin fontkit, pdf-lib solo ofrece las 14 fuentes estándar. El contenido no cambia (FR-026), así que la inmutabilidad de los documentos emitidos no se ve afectada.
- **Alternatives considered**: renderizar HTML a PDF con un navegador — no disponible en Workers y mucho más caro; seguir con Helvetica — válido como reserva, pero rompe la coherencia con la app.

## R13. Correos (incremento 7)

- **Decision**: una plantilla común en `layout.ts` con tablas de 600 px y estilos en línea, Nunito con reserva a la tipografía del sistema, logo como imagen alojada con texto alternativo, botón principal turquesa con texto `#1B1F27`. Los correos al cliente final llevan la marca del emisor y «Enviado con FACTUM» en el pie.
- **Rationale**: compatibilidad amplia con clientes de correo; coherencia con el componente «Correo» del lienzo.
- **Alternatives considered**: una librería de plantillas de correo (MJML, React Email) — añade dependencia y paso de compilación para ocho plantillas sencillas.

## R11. Coste y rendimiento

- **Decision**: sin servicios nuevos; única dependencia nueva `@pdf-lib/fontkit` (incremento 6) (Nunito autoalojada, iconos de `lucide-react` ya instalada). Peso añadido estimado: ~60–80 KB de fuente (woff2, cacheada) + < 100 KB de imágenes cacheadas con `Cache-Control` de estáticos. Coste mensual incremental: 0 € a volumen actual y a 10x (estáticos servidos por Cloudflare).
- **Rationale**: Principio IV; SC-008.
