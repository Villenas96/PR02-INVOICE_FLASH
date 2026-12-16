# Feature Specification: Interfaz FACTUM según el brand book

**Feature Branch**: `claude/intelligent-meitner-os237t`

**Created**: 2026-12-15

**Status**: Draft

**Input**: User description: "Rediseño visual de la interfaz de FACTUM según el Mini Brand Book (noviembre 2026) y el diseño de referencia en el lienzo https://claude.ai/artifact/TYegKGHwbVe75qt9gSu27z. Aplicar identidad: paleta Marfil #F5F3EE (fondo), blanco (superficies), Turquesa #20B8A6 (relleno de acción principal con texto grafito), turquesa texto #0B7468 (enlaces/etiquetas, AA), turquesa suave #DDF4F0, Grafito #252A34 (texto y bloques de confianza); tipografía Nunito (400–900, cifras tabulares); radios 12 px controles / 22 px tarjetas; logo (símbolo + wordmark) y mascota extraídos del brand book. Pantallas: shell de la app, Resumen/panel de cobros, editor de documento, onboarding/bienvenida, pantallas de auth. Chips de estado de cobro con colores AA. Reglas de mascota. Tono cercano, de tú. Sin cambios de lógica de negocio, datos ni API; WCAG 2.1 AA; el PDF de factura queda fuera de alcance [ampliado el 15/12/2026: PDF y correos entran en alcance, ver US6]. El nombre de producto visible pasa a ser FACTUM."

## Contexto

FACTUM (antes "Invoice Flash") tiene ya un brand book conceptual (Mini Brand Book, noviembre 2026) con esencia ("Tú a lo tuyo. FACTUM al resto."), valores (simple, cercana, fiable), logotipo, paleta de tres colores, referencia tipográfica y una mascota con reglas de uso. La interfaz actual usa el aspecto neutro por defecto del sistema de componentes (grises, tipografía genérica) y todavía muestra "Invoice Flash" en varias pantallas.

El diseño de referencia aprobado vive en el lienzo de diseño enlazado arriba. Tras la ampliación del 15/12/2026 cubre la app completa en cinco páginas: **App** (todas las rutas autenticadas: Resumen sencillo y Pro, documentos, detalle, editor, clientes, productos e importación, recurrentes, conciliación, exportar, ajustes, plan, pago completado, bienvenida y consentimiento de asistentes de IA), **Acceso y páginas públicas** (landing, entrar, registro, recuperar y restablecer contraseña, invitación de gestoría, enlace público), **Documentos generados** (PDF de factura, proforma, presupuesto, albarán y recibo; ocho correos), **Móvil** (390 px) y **Sistema y componentes** (tokens, barra lateral, panel de marca, documento A4, correo, estados y diálogos). Esta especificación traslada esa identidad a toda la aplicación, sus documentos y sus correos sin tocar comportamiento, datos ni contratos.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Identidad FACTUM en toda la app (Priority: P1)

Como autónomo que usa FACTUM, al entrar en cualquier pantalla de la aplicación veo la misma identidad: fondo marfil, superficies blancas, texto grafito, acciones principales en turquesa, la tipografía de la marca y el logotipo de FACTUM en la navegación. El nombre "Invoice Flash" no aparece en ningún sitio.

**Why this priority**: es la base de todo lo demás. Con solo esta historia (cambio del sistema visual global + logo + nombre) toda la app ya "se siente" FACTUM aunque las pantallas mantengan su disposición actual, y cumple el principio de consistencia visual (un único sistema de diseño).

**Independent Test**: recorrer las pantallas principales (resumen, documentos, clientes, productos, ajustes, facturación, login) y comprobar que colores, tipografía, radios, logo y nombre corresponden al brand book, sin estilos sueltos por pantalla.

**Acceptance Scenarios**:

1. **Given** un usuario autenticado, **When** abre cualquier pantalla de la app, **Then** el fondo general es marfil, las tarjetas y superficies son blancas, el texto principal es grafito y la tipografía es la de la marca.
2. **Given** cualquier pantalla con una acción principal (p. ej. "Nueva factura", "Emitir factura", "Guardar"), **When** se muestra, **Then** esa acción tiene relleno turquesa con texto grafito y es la única acción con ese tratamiento en su zona.
3. **Given** cualquier pantalla web de la aplicación (incluidas auth, enlace público de documento y aceptación de gestoría), **When** se busca el texto "Invoice Flash", **Then** no aparece; el producto se llama FACTUM.
4. **Given** la pestaña del navegador, **When** se abre la app, **Then** el título y el icono corresponden a FACTUM.

---

### User Story 2 - Navegación y panel de cobros (Priority: P2)

Como autónomo, entro en el Resumen y encuentro una barra lateral con el logo, un botón "Nueva factura" destacado, la navegación con el elemento activo resaltado y una tarjeta con mi plan. En el contenido veo de un vistazo cuánto he cobrado, cuánto está pendiente y cuánto está vencido —el vencido destacado en un bloque oscuro con acceso a enviar recordatorio— y debajo la tabla de facturas con filtros y un chip de color por estado de cobro.

**Why this priority**: es la pantalla en la que más tiempo pasa el usuario y la que mejor transmite "controla tus cobros". Depende de la historia 1 solo para los tokens.

**Independent Test**: abrir el Resumen con datos de ejemplo que incluyan facturas en los cuatro estados de cobro y comparar con el tablero "Resumen (panel de cobros)" del lienzo.

**Acceptance Scenarios**:

1. **Given** un usuario autenticado en escritorio, **When** abre el Resumen, **Then** ve la barra lateral con logo, botón "Nueva factura", navegación (elemento activo con fondo blanco e icono turquesa) y tarjeta de plan con enlace a mejorar.
2. **Given** facturas cobradas, pendientes y vencidas, **When** se muestra el Resumen, **Then** aparecen tres indicadores (Cobrado, Pendiente, Vencido) con cifras en números tabulares y el de Vencido en bloque grafito con enlace a enviar recordatorio cuando hay importe vencido.
3. **Given** la tabla de facturas, **When** se muestra cada fila, **Then** el estado aparece como chip con color propio y texto: Pagada (turquesa suave), Pendiente (ámbar), Parcial (azul), Vencida (rojo) y, donde aplique, Borrador (neutro).
4. **Given** un móvil (≈390 px de ancho), **When** se abre el Resumen, **Then** la navegación se recoge en un menú accesible, los indicadores se apilan y la tabla se desplaza en horizontal dentro de su tarjeta sin desbordar la página.
5. **Given** un usuario en plan Pro, **When** ve la barra lateral, **Then** la tarjeta de plan no ofrece "Mejorar a Pro" (refleja el plan real, como hoy).

---

### User Story 3 - Editor de documento con totales claros (Priority: P3)

Como autónomo que crea una factura, veo una cabecera fija con volver, título, estado de guardado, vista previa y "Emitir factura"; el formulario organizado en tarjetas (cliente y fechas, conceptos, notas) y a un lado un bloque grafito con el total a cobrar, base, IVA y retención, más las opciones al emitir y el aviso de que una factura emitida no se puede modificar.

**Why this priority**: es el flujo crítico (crear y enviar factura). Mejorar la jerarquía visual reduce errores, pero el flujo ya funciona, así que va después del marco global y el panel.

**Independent Test**: crear un borrador con dos líneas, comprobar la disposición frente al tablero "Nueva factura" y emitirlo sin que cambie ningún paso ni cálculo respecto a hoy.

**Acceptance Scenarios**:

1. **Given** el editor de un borrador, **When** se muestra, **Then** la acción "Emitir" es la principal (turquesa) y "Vista previa"/"Guardar" son secundarias.
2. **Given** líneas con importes, **When** cambian cantidades o precios, **Then** el bloque de totales se actualiza igual que hoy, con cifras tabulares y formato español.
3. **Given** el editor, **When** se muestra, **Then** aparece un aviso en lenguaje claro de que tras emitir solo se puede anular o rectificar.
4. **Given** el editor de proformas, presupuestos o albaranes, **When** se muestra, **Then** usa la misma estructura visual adaptando textos al tipo de documento.

---

### User Story 4 - Bienvenida y primeros pasos con la mascota (Priority: P4)

Como autónomo que acaba de registrarse, me recibe una pantalla con el lema "Tú a lo tuyo. FACTUM al resto.", una explicación breve, mis pasos de configuración con su progreso y la mascota saludándome. Mientras no termine, el Resumen me muestra una tarjeta compacta de primeros pasos con la mascota y el avance.

**Why this priority**: humaniza la primera experiencia (lo que el brand book reserva para la mascota), pero no bloquea el uso diario.

**Independent Test**: registrar una cuenta nueva y completar el onboarding comparando con el tablero "Bienvenida / primeros pasos"; comprobar que la tarjeta del Resumen desaparece al completar.

**Acceptance Scenarios**:

1. **Given** una cuenta nueva, **When** entra por primera vez, **Then** ve la bienvenida con lema, pasos (hechos, actual y pendientes diferenciados también sin depender del color) y la mascota.
2. **Given** onboarding incompleto, **When** abre el Resumen, **Then** ve la tarjeta de primeros pasos con mascota, texto de los pasos restantes, barra de progreso y enlace "Continuar".
3. **Given** onboarding completo, **When** abre el Resumen, **Then** la tarjeta no aparece.
4. **Given** la opción "Saltar por ahora", **When** se usa, **Then** el comportamiento es el mismo que el actual de omitir onboarding.

---

### User Story 5 - Acceso y pantallas públicas con la marca (Priority: P5)

Como persona que inicia sesión, se registra, recupera la contraseña, abre el enlace público de un documento o acepta una invitación de gestoría, veo la marca FACTUM (logo, colores, tipografía) con el mismo tono cercano.

**Why this priority**: son pantallas de paso; ganan coherencia con la historia 1 y aquí solo se pulen.

**Independent Test**: recorrer login, registro, recuperación, restablecimiento, enlace público y aceptación de gestoría y verificar marca y contraste.

**Acceptance Scenarios**:

1. **Given** la pantalla de login, **When** se muestra, **Then** aparece el logotipo completo de FACTUM, la tarjeta del formulario sobre fondo marfil y la acción principal en turquesa.
2. **Given** el enlace público de un documento visto por un cliente final, **When** se muestra, **Then** los datos del emisor tienen prioridad y FACTUM aparece de forma discreta, sin mascota.

---

### User Story 6 - Documentos PDF y correos con la misma identidad (Priority: P6)

Como autónomo, quiero que las facturas, proformas, presupuestos, albaranes y recibos que envío, y los correos que reciben mis clientes y mi gestoría, tengan un aspecto cuidado y coherente con la app, pero con mis datos como protagonistas.

**Why this priority**: es lo que ve el cliente final; hasta ahora quedaba fuera. Va al final porque depende de los tokens (US1) y toca el generador de PDF.

**Independent Test**: generar un PDF de cada tipo con los datos de ejemplo y enviar cada correo a un buzón de prueba; comparar con la página «Documentos generados» del lienzo y comprobar que el contenido (campos, importes, textos legales) es idéntico al de la versión anterior.

**Acceptance Scenarios**:

1. **Given** una factura emitida, **When** se genera su PDF, **Then** el emisor (logo o iniciales, nombre, NIF) encabeza el documento, el tipo y número aparecen arriba a la derecha, el total a pagar va en un bloque grafito y FACTUM no aparece salvo, como mucho, en una mención discreta.
2. **Given** una proforma, **When** se genera su PDF, **Then** incluye de forma destacada «Documento sin validez fiscal de factura.».
3. **Given** un recordatorio de cobro, **When** el cliente lo recibe, **Then** el correo lleva la marca del emisor, el importe pendiente, el vencimiento y un botón al enlace público; nunca la mascota.
4. **Given** un correo de cuenta (verificar, recuperar, gestoría, plan), **When** se recibe, **Then** lleva el logotipo de FACTUM, un único botón principal turquesa con texto grafito y el pie de marca.

---

### Edge Cases

- **Estados vacíos** (sin facturas, sin clientes, sin productos, filtros sin resultados): usan un mensaje cercano con acción clara; la mascota puede aparecer solo en estados vacíos de "primeros pasos" (aún no hay datos), nunca en "filtros sin resultados" ni junto a importes.
- **Errores** (carga fallida, validación): siguen siendo accionables; el rojo de error mantiene contraste AA sobre blanco y marfil y nunca se confunde con el turquesa de acción.
- **Importes largos** (p. ej. 1.234.567,89 €): caben en los indicadores y en la tabla sin cortarse; si no caben, se reduce el tamaño antes que truncar.
- **Nombres de cliente largos**: se ajustan o recortan con el nombre completo accesible.
- **Usuario con rol gestoría (solo lectura)**: no ve acciones principales de escritura (como hoy); la barra lateral no muestra "Nueva factura".
- **Fuente de la marca no disponible**: la interfaz sigue legible con una tipografía de reserva sin saltos de maquetación graves.
- **Preferencia de movimiento reducido**: no se añaden animaciones que no se puedan desactivar.
- **Imágenes del logo/mascota sin cargar**: el nombre FACTUM sigue visible como texto y la mascota es decorativa (no transmite información).
- **Modo oscuro del sistema operativo**: la app se muestra en su tema claro de marca (ver supuestos).
- **PDF de varias páginas**: la cabecera del emisor se repite en formato compacto, los totales y el bloque de pago van solo al final y el pie muestra «Página x de y».
- **Emisor sin logo**: el PDF, el enlace público y los correos muestran un distintivo con sus iniciales sobre grafito.
- **Clientes de correo sin fuentes web ni imágenes**: el correo se lee completo con la tipografía de reserva y con las imágenes bloqueadas (texto alternativo en el logo).

## Requirements *(mandatory)*

### Functional Requirements

**Sistema visual (base)**

- **FR-001**: La interfaz MUST usar un único conjunto de tokens de marca: fondo Marfil `#F5F3EE`, superficie Blanco `#FFFFFF`, texto Grafito `#252A34`, acción Turquesa `#20B8A6`, turquesa para texto/enlaces `#0B7468`, turquesa suave `#DDF4F0`, más los neutros, bordes y colores de estado definidos en el tablero "Sistema visual" del lienzo.
- **FR-002**: Ninguna pantalla MUST definir colores, radios o tipografías propias fuera de esos tokens (consistencia visual de la constitución).
- **FR-003**: La tipografía de interfaz MUST ser Nunito (pesos 400–900) con alternativa sans serif; las cifras monetarias MUST mostrarse con números tabulares.
- **FR-004**: Los controles (botones, campos, selects) MUST usar radio de 12 px; los botones principales y secundarios y los campos de formulario MUST tener una altura mínima de 44 px; las acciones compactas dentro de tablas, menús y barras de herramientas pueden bajar a 36 px siempre que mantengan separación suficiente entre objetivos. Las tarjetas MUST usar radio de 22 px.
- **FR-005**: La acción principal MUST tener relleno turquesa con texto grafito; las secundarias, fondo blanco con borde; las destructivas (anular), borde y texto rojo; las de confianza alternativa, relleno grafito con texto marfil.
- **FR-006**: El turquesa `#20B8A6` MUST NOT usarse como color de texto sobre fondos claros (no alcanza 4,5:1); para texto se usa `#0B7468`.
- **FR-007**: El foco de teclado MUST ser visible en todos los elementos interactivos con borde turquesa y halo suave, con contraste suficiente sobre blanco y marfil.

**Marca**

- **FR-008**: Todo texto visible al usuario en la aplicación web y en los correos MUST referirse al producto como "FACTUM"; "Invoice Flash" MUST desaparecer de la interfaz, títulos de página y metadatos visibles.
- **FR-009**: La navegación y las pantallas de acceso MUST mostrar el logotipo oficial (símbolo de hojas + wordmark FACTUM) en versión plana y legible.
- **FR-010**: El icono de la pestaña del navegador MUST ser el símbolo de FACTUM.

**Shell y navegación**

- **FR-011**: En escritorio, la app MUST mostrar una barra lateral con logo, botón "Nueva factura" (cuando el usuario puede crear), la navegación existente según plan y rol (sin cambiar qué elementos aparecen) con el elemento activo destacado e iconos, y una tarjeta con el plan actual y su llamada a mejorar cuando aplique.
- **FR-012**: En móvil, la navegación MUST plegarse en un menú accesible por teclado y lector de pantalla; ninguna vista MUST producir desplazamiento horizontal de página.

**Resumen / panel de cobros**

- **FR-013**: El Resumen MUST mostrar los indicadores Cobrado, Pendiente y Vencido con etiqueta, cifra y una línea de contexto; Vencido MUST destacarse en bloque grafito con enlace a la acción de recordatorio existente cuando haya importe vencido.
- **FR-014**: Los estados de cobro MUST mostrarse como chips con texto (no solo color) y colores con contraste AA: Pagada, Pendiente, Parcial, Vencida y Borrador; el mismo chip MUST usarse en todas las listas y detalles de documentos.
- **FR-015**: Las tablas de datos MUST tener cabeceras en versalitas pequeñas, filas separadas por líneas suaves, importes alineados a la derecha y desplazamiento horizontal propio en pantallas estrechas.

**Editor de documento**

- **FR-016**: El editor MUST tener cabecera con volver, título, estado de guardado, vista previa y acción principal de emitir; el contenido MUST organizarse en tarjetas (cliente y fechas, conceptos, notas) con un bloque lateral grafito de totales.
- **FR-017**: El editor MUST mostrar, antes de emitir, un aviso en lenguaje claro de que un documento emitido solo se puede anular o rectificar.

**Bienvenida, primeros pasos y mascota**

- **FR-018**: El onboarding MUST mostrar el lema de marca, una explicación breve, los pasos existentes con su estado (hecho / actual / pendiente, distinguibles sin color) y la mascota.
- **FR-019**: Mientras el onboarding no esté completo, el Resumen MUST mostrar una tarjeta compacta de primeros pasos con mascota, progreso ("n de m") y enlace para continuar.
- **FR-020**: La mascota MUST aparecer solo en bienvenida, primeros pasos, estados vacíos iniciales y mensajes positivos (p. ej. confirmación de primera factura emitida). MUST NOT aparecer junto a importes, IVA, vencidos, tablas ni datos fiscales.
- **FR-021**: La mascota y las ilustraciones MUST tratarse como decorativas (sin texto alternativo que repita contenido) salvo cuando transmitan información.

**Tono y alcance**

- **FR-022**: Los textos nuevos o modificados por este rediseño MUST usar tuteo, frases cortas y sin tecnicismos, coherentes con los valores simple, cercana y fiable.
- **FR-023**: El rediseño MUST NOT cambiar reglas de negocio, cálculos, permisos, datos almacenados, rutas ni contratos de API; cualquier flujo debe tener los mismos pasos que antes.
- **FR-024**: Todas las pantallas rediseñadas MUST cumplir WCAG 2.1 AA (contraste 4,5:1 en texto normal y 3:1 en texto grande y componentes, navegación por teclado, etiquetas en formularios).

**Documentos generados y correos**

- **FR-025**: Los PDF de los cinco tipos de documento MUST seguir la plantilla A4 del lienzo: franja turquesa superior, emisor arriba a la izquierda, tipo y número arriba a la derecha, bloques Emisor/Cliente, fila de tres fechas o datos clave según el tipo, tabla de líneas con cabecera grafito, totales con bloque grafito, bloque de pago sobre marfil, observaciones y pie con datos del emisor y «Página x de y».
- **FR-026**: El contenido de los PDF (campos, textos legales, importes, orden de los datos fiscales, aviso de proforma, «Válido hasta», «Fecha de pago», «Factura relacionada», «Importe cobrado») MUST ser el mismo que genera hoy la aplicación; el rediseño solo cambia la presentación.
- **FR-027**: Los PDF MUST priorizar la identidad del emisor; la marca FACTUM no aparece en el cuerpo del documento y la mascota nunca aparece en un PDF.
- **FR-028**: Los correos MUST usar una única plantilla de 600 px: cabecera con la marca correspondiente (la del emisor en correos al cliente final, la de FACTUM en correos de cuenta), etiqueta de contexto, titular, resumen de datos clave cuando existan, un único botón principal y pie de marca. Los correos al cliente final dicen «Enviado con FACTUM» de forma discreta.
- **FR-029**: La landing pública (`/`) MUST seguir el tablero «Página de inicio» del lienzo, con los precios del plan leídos de la configuración existente (nunca escritos a mano).
- **FR-030**: El enlace público del documento MUST mostrar el documento A4, un resumen con importe y estado de cobro, y las instrucciones de pago con acción de copiar IBAN, tanto en escritorio como a 390 px.

### Key Entities

- **Token de marca**: valor con nombre (color, tipografía, radio, sombra, espaciado) que define el aspecto; fuente única para toda la interfaz.
- **Estado de cobro visual**: correspondencia entre cada estado de cobro existente (pagada, pendiente, parcial, vencida) o borrador y su chip (texto, color de fondo, color de texto).
- **Recurso de marca**: logotipo completo, símbolo y mascota, con sus reglas de uso.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El 100 % de las pantallas web de la aplicación muestra el nombre FACTUM y ninguna muestra "Invoice Flash".
- **SC-002**: 0 infracciones de accesibilidad graves o críticas en la revisión automática de las pantallas rediseñadas, y todo el texto supera 4,5:1 (3:1 si es grande).
- **SC-003**: Todas las pantallas, PDF y correos del lienzo coinciden con su tablero en colores, tipografía, radios y jerarquía según revisión del propietario del producto.
- **SC-004**: Crear y emitir una factura requiere el mismo número de pasos que antes del rediseño (ni uno más).
- **SC-005**: Todas las pantallas son usables a 390 px de ancho sin desplazamiento horizontal de página.
- **SC-006**: Ninguna pantalla con importes, IVA o vencidos muestra la mascota (verificable recorriendo las vistas).
- **SC-007**: En una prueba con al menos 5 autónomos, al menos 4 identifican en menos de 5 segundos cuánto tienen vencido al abrir el Resumen.
- **SC-008**: La primera visualización de las pantallas principales no empeora de forma perceptible respecto a la versión actual (mismo orden de magnitud de tiempo de carga).
- **SC-009**: Para un mismo documento, el texto extraído del PDF nuevo contiene todos los datos del PDF anterior (comparación automática de campos).
- **SC-010**: Los ocho correos se leen completos y con el botón visible en los principales clientes de correo de escritorio y móvil, también con imágenes bloqueadas.

## Assumptions

- El lienzo de diseño enlazado es la referencia visual aprobada y cubre todas las rutas; si aparece una pantalla nueva no dibujada, hereda los tokens y componentes del tablero «Sistema y componentes».
- La interfaz es solo de tema claro: el brand book no define una versión oscura, así que la app no cambia a tema oscuro por la preferencia del sistema operativo.
- El PDF entra en alcance (ampliación del 15/12/2026) solo en su presentación: los datos y textos legales no cambian. Los PDF ya generados y guardados en caché se conservan tal cual; el nuevo diseño se aplica a los que se generen después del despliegue.
- Los correos transaccionales entran en alcance con la plantilla común del lienzo; sus asuntos y textos solo cambian donde el lienzo los reescribe en el tono de marca.
- Los recursos de marca (logo, símbolo, mascota) se obtienen del brand book en la mejor resolución disponible; si la marca entrega versiones vectoriales más adelante, se sustituirán sin cambiar la especificación.
- Nunito se considera la tipografía de interfaz (el brand book la cita como referencia, no como fuente exacta del logotipo; el wordmark se usa como imagen).
- Los datos de ejemplo que aparecen en el lienzo (clientes, importes, "Estudio Norte") son ilustrativos y no forman parte del producto.
- La landing pública (`/`) se rediseña según el lienzo; los precios aparecen como `[PRECIO]` en el lienzo porque se leen de la configuración de planes.
