# Traspaso a sesión local: FACTUM (rediseño fusionado, pendiente de desplegar)

Pega todo este texto como primer mensaje en una sesión local de Claude Code abierta en tu copia del repositorio `Villenas96/PR02-INVOICE_FLASH`.

---

Retomas trabajo de una sesión en la nube. Lee `CLAUDE.md` y respeta sus reglas: pnpm únicamente (nunca npm/npx), UI y documentación en español, código y commits en inglés, sin secretos en el repo.

## Estado actual

- `main` en `014f9c6` ya incluye:
  - **PR #52** (feature `003-factum-brand-ui`): rediseño FACTUM de la interfaz, los PDF y los correos. Spec, plan y tareas en `specs/003-factum-brand-ui/`; las 49 tareas están hechas.
  - **PR #53**: `pnpm.overrides` para `cross-spawn` 7.1.2 y `ws` 8.23.2, que corrigen avisos high/critical de `pnpm audit`.
- La rama `claude/intelligent-meitner-os237t` ya está fusionada y no hay trabajo sin subir.
- El rediseño no tiene migraciones de base de datos ni cambios de API o colas.
- **Nada se ha desplegado todavía.** El despliegue a Cloudflare Workers es manual.

## Tareas, en orden

### 1. Preparar la copia local

```bash
git checkout main && git pull
```

```bash
pnpm install --frozen-lockfile
```

El lockfile se editó a mano en la nube porque `cdn.sheetjs.com` respondía 403 al descargar `xlsx`. CI validó la instalación estricta. Si aquí `pnpm install` cambia `pnpm-lock.yaml`, revisa el diff antes de seguir y no lo subas sin entenderlo.

Comprueba después que todo pasa:

```bash
pnpm lint && pnpm typecheck && pnpm test
```

Lint deja 1 aviso que ya existía en `src/worker-entry.ts`. Si `biome check --write` convierte ahí `@ts-ignore` en `@ts-expect-error`, revierte ese fichero.

### 2. CI en rojo en `main`: e2e de tiempos

Después de fusionar, el job «E2E tests» de `main` (commit `014f9c6`) falló en una sola prueba:
`tests/e2e/accessibility-feedback.spec.ts:250` («v2 mutations give visible feedback within 100 ms under a delayed network»). Midió 107, 125 y 107 ms contra un límite de 100 ms. Las otras 90 pruebas pasaron.

El mismo árbol de código pasó esa prueba en la PR, así que puede ser carga del runner. Aun así hay que comprobarlo:

1. Relanza una vez el job fallido desde GitHub Actions (o `gh run rerun <run_id> --failed`).
2. Si vuelve a fallar, investiga si el rediseño hace más lenta la primera respuesta visual en `/exports`, `/catalog/import` o la pestaña «Gestoría» de `/settings`. Mira las transiciones, la fuente Nunito y la nueva barra lateral.
3. Reprodúcelo en local con `pnpm test:e2e` y córrigelo en una rama nueva con su PR.

Nunca subas el límite de 100 ms ni desactives la prueba.

### 3. Revisión manual antes de desplegar

Con `pnpm dev`, recorre la sección 3 de `specs/003-factum-brand-ui/quickstart.md`. Fíjate sobre todo en tres cosas que CI no ve:

- **Editor a unos 1280 px:** las líneas de factura ahora van en dos columnas; en una fila solo desde 1536 px.
- **PDF real con 7 u 8 tipos de IVA y observaciones largas:** el texto largo de pago y observaciones se reduce para caber en su recuadro.
- **Correo real:** envíate una factura a ti mismo.

### 4. Desplegar (primero staging, después producción)

Sigue `docs/operations/deployment-checklist.md` paso a paso. Resumen:

1. **Antes de desplegar:**
   - CI en verde en el commit que vas a desplegar.
   - `pnpm audit --audit-level=high` sin hallazgos.
   - Evento de prueba de Sentry enviado.
   - `pnpm verify:predeploy` con la evidencia guardada fuera del repositorio.
   - La PR #52 se fusionó sin una revisión aprobada en GitHub: anótalo en el registro de cambios si vuestro proceso la exige.
2. **Migraciones:** `DATABASE_URL='<url directa del entorno>' pnpm db:migrate:prod`. Este cambio no trae migraciones nuevas, pero se ejecuta igual por procedimiento.
3. **Despliegue** desde un worktree limpio, sin ficheros `.env*`:
   ```bash
   git worktree add --detach ../factum-deploy origin/main
   ```
   ```bash
   cd ../factum-deploy && pnpm install --frozen-lockfile && pnpm cf-typegen
   ```
   ```bash
   DATABASE_URL=postgresql://build:build@localhost:5432/unused BETTER_AUTH_SECRET=build-time-placeholder pnpm exec opennextjs-cloudflare build
   ```
   Comprueba que `.open-next/cloudflare/next-env.mjs` exporta objetos vacíos y luego:
   ```bash
   pnpm exec wrangler deploy --env staging
   ```
   Apunta el ID de versión que devuelve `wrangler`. Repite después con `--env production`.
4. **Después de desplegar (menos de 24 h):**
   - Prueba en un móvil real: registro, emitir una factura, descargar el PDF, abrir el enlace público sin sesión y comprobar que las DLQ están vacías.
   - `pnpm verify:postdeploy`.
   - Las comprobaciones del rediseño del punto 3, ahora contra el entorno desplegado.
5. **Si algo falla:** `pnpm exec wrangler rollback <version-id> --env <entorno>`.

**Pide confirmación al usuario antes de cada despliegue y de cada comando que toque staging o producción.** Nunca pegues secretos, URLs de conexión ni datos de clientes en el chat ni en el repo.

## A tener en cuenta

- Los PDF ya emitidos están guardados en R2 (`documents/<id>/pdf/v1.pdf`) y **conservan el diseño antiguo**. Solo los documentos emitidos tras el despliegue salen con el diseño FACTUM.
- Las fuentes Nunito del PDF van como base64 en `src/services/pdf/fonts/`, con su licencia OFL.

## Pendientes menores, fuera del rediseño

- La página `/documents` muestra «Nueva factura» también al rol de gestoría, que es de solo lectura. Ya pasaba antes del rediseño. Pregunta al usuario si se oculta, en una PR aparte.
- La rama ya fusionada `claude/audit-overrides-1797382892` sigue en GitHub. Se puede borrar.
