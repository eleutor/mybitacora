# Auditoría de seguridad — Mi Bitácora

- **Fecha:** 20 de diciembre de 2026
- **Alcance:** código fuente de la aplicación web y de escritorio (Tauri 2), configuración de seguridad, cadena de publicación en GitHub Actions y configuración del repositorio `eleutor/mybitacora`.
- **Versión auditada:** 1.2.0 (con las correcciones de esta auditoría incluidas en la versión 1.3.0).

## Resumen ejecutivo

Mi Bitácora es una aplicación local, sin backend ni telemetría, con una superficie de ataque pequeña. No se han encontrado vulnerabilidades críticas ni ejecuciones remotas de código en el código de la aplicación.

Los puntos más importantes son:

1. **Los binarios de Windows no tienen firma Authenticode.** Smart App Control bloquea los instaladores y ejecutables nuevos sin firmar, lo que impide las actualizaciones automáticas y manuales en equipos con SAC activado. Es el riesgo operativo principal y requiere firma externa (SignPath Foundation, Microsoft Store/MSIX o certificado OV/OSS de pago).
2. La importación de copias de seguridad no validaba suficientemente el contenido y usaba `fetch()` con URLs `data:`. **Corregido** en 1.3.0.
3. «Borrar todos mis datos» no borraba la clave de OpenAI guardada en `localStorage`. **Corregido** en 1.3.0.
4. El bloqueo con PIN/contraseña es una barrera de acceso local, **no cifrado de los datos**. Se ha reforzado (PBKDF2-SHA256 con 600 000 iteraciones, validación de configuración y retardo tras intentos fallidos), pero el PIN de 4 dígitos sigue siendo débil frente a un atacante con acceso al almacenamiento local.
5. La clave privada de firma de actualizaciones está sin contraseña en el perfil del usuario y como secreto de GitHub. Si se compromete junto con la cuenta de GitHub, permite firmar actualizaciones maliciosas.

| Severidad | Total | Abiertos | Corregidos / mitigados |
| --- | ---: | ---: | ---: |
| Alta | 1 | 1 | 0 |
| Media | 5 | 3 | 2 |
| Baja / informativa | 5 | 5 | 0 |
| Crítica | 0 | 0 | 0 |

## Metodología

- Revisión manual de todo el código TypeScript/React (`src/`), configuración Tauri (`src-tauri/`), hook NSIS, scripts de publicación y workflow de GitHub Actions.
- Revisión de la configuración del repositorio y de Actions mediante la API de GitHub (permisos, secretos, colaboradores, hooks, claves de despliegue, protección de ramas, análisis de seguridad).
- `npm audit` sobre el árbol de dependencias actual.
- Pruebas unitarias manuales de la lógica de bloqueo (`lock.ts`) y comprobación de compilación (`tsc -b && vite build`).
- Inspección de los eventos de Code Integrity / Smart App Control del equipo de pruebas.

**Limitaciones:** no se ha podido ejecutar la app de escritorio en este equipo por Smart App Control, por lo que no hubo pruebas dinámicas de la app empaquetada (micrófono, arrastre de ficheros, CSP efectiva en WebView2, actualizador). No se ha ejecutado `cargo audit` (requiere compilar herramientas que SAC bloquea), ni fuzzing, ni una auditoría de infraestructura de GitHub, Microsoft u OpenAI. Este informe no constituye una garantía de ausencia de vulnerabilidades.

## Hallazgos

### A-01 — Alta — Binarios de Windows sin firma Authenticode (abierto)

**Descripción.** El instalador NSIS y el ejecutable `mybitacora.exe` solo están firmados con minisign para el actualizador de Tauri, no con Authenticode. Windows no reconoce al editor y Smart App Control bloquea las versiones nuevas sin firma cuando Microsoft Intelligent Security Graph no las reconoce todavía.

**Evidencia.**

- En el equipo de pruebas, los intentos de actualizar a 1.1.0, 1.1.1 y 1.2.0 generaron eventos de Code Integrity `3077/3033` y de Smart App Control (`Policy ID {0283ac0f-fff1-49ae-ada1-8a933130cad6}`). El mismo bloqueo ocurrió al ejecutar manualmente el instalador 1.2.0 descargado en `Downloads`.
- La versión 1.0.0 sí se instaló manualmente el 19/12 porque la nube de Microsoft la clasificó como segura en ese momento; no es un comportamiento fiable para versiones futuras.
- `npm audit` no reporta vulnerabilidades; el problema es de confianza del sistema operativo, no de código.

**Impacto.** Las actualizaciones desde la app y la instalación manual fallan en equipos con SAC activado; en otros equipos SmartScreen muestra «editor desconocido». No afecta a la integridad de las actualizaciones que sí se instalan: el actualizador verifica minisign y `requireSignedVersion: true`.

**Remediación.** Firmar ejecutable e instalador con un certificado Authenticode de una CA del Microsoft Trusted Root Program: SignPath Foundation (gratis para proyectos open source con aprobación), Microsoft Store/MSIX (la Store firma y actualiza) o certificado OSS/OV de pago (Certum Open Source ~49 €/año). Al firmar con Authenticode hay que generar la firma minisign del actualizador sobre el instalador ya firmado.

### M-01 — Media — Importación de copias de seguridad sin validación suficiente (corregido en 1.3.0)

**Descripción.** `src/lib/backup.ts` anteriormente:

- llamaba a `fetch(dataUrl)` con el valor `dataUrl` procedente del archivo, sin comprobar que fuera un `data:` URL ni el tipo MIME;
- no limitaba el tamaño del archivo, de los blobs ni el número de elementos, permitiendo agotar memoria o cuota de IndexedDB con una copia manipulada;
- convertía fechas, valoraciones, IDs y tipos sin validarlos; fechas como `__proto__` podían alterar prototipos de mapas usados internamente y valoraciones arbitrarias podían romper la lógica de la interfaz;
- aceptaba blobs de cualquier MIME (por ejemplo HTML) en audios y fotos.

**Impacto.** Un archivo de copia de seguridad malicioso o corrupto podía provocar denegación de servicio local (memoria/almacenamiento), comportamiento inesperado de la interfaz o almacenar contenido no válido. El riesgo era bajo para un atacante remoto, pero relevante si el usuario importa una copia compartida por terceros. Además, `fetch(data:...)` puede ser bloqueado por la CSP de producción (`connect-src` no incluye `data:`), rompiendo la importación en escritorio.

**Corrección aplicada.** `dataUrlToBlob` ahora:

- solo acepta `data:` URL con `;base64` y MIME `image/*` o `audio/*` según el tipo de medio;
- decodifica con `atob()` y `Blob` directamente, sin `fetch()` ni peticiones de red;
- limita el archivo de copia a 256 MiB y cada medio a 64 MiB decodificados;
- valida fechas `YYYY-MM-DD` reales, IDs, tipos, valoraciones (enteras 1–5 o nulas), duraciones y timestamps;
- deduplica IDs/fechas y descarta registros estructuralmente inválidos, con mensajes de error traducidos (`backup.invalidMedia`, `backup.tooLarge`).

### M-02 — Media — «Borrar todos mis datos» no eliminaba la clave de OpenAI (corregido en 1.3.0)

**Descripción.** `handleClear` en `SettingsModal.tsx` vaciaba las tablas de IndexedDB pero dejaba `mybitacora.openaiKey` en `localStorage`.

**Impacto.** Un usuario que borrase todos sus datos conservaba un secreto de API y seguía teniendo configurada la transcripción externa, en contra de lo esperado.

**Corrección aplicada.** Al borrar todos los datos se elimina también la clave de OpenAI (`setApiKey('')`) y el campo del formulario se vacía; el mensaje de confirmación lo indica. Se mantienen tema, idioma y bloqueo por ser preferencias de la app.

### M-03 — Media — Bloqueo local sin cifrado y con PIN débil (mitigado; riesgo residual aceptado)

**Descripción.** El bloqueo de acceso se comprueba en el renderer: la configuración se guarda en `localStorage` (`mybitacora.lock`) y los datos siguen en IndexedDB sin cifrar. Un PIN de 4 dígitos tiene solo 10 000 combinaciones y el hash puede atacarse offline si se copia el perfil. Quien tenga acceso de escritura al perfil puede borrar la configuración y desbloquear la app; la pantalla de bloqueo no es una frontera criptográfica.

**Mitigaciones aplicadas en 1.3.0.**

- PBKDF2-SHA256 con 600 000 iteraciones (antes 210 000; las configuraciones antiguas siguen siendo válidas porque guardan su número de iteraciones).
- Validación estricta de la configuración: sal de 16 bytes, hash de 32 bytes, tipo permitido e iteraciones entre 10 000 y 2 000 000. Una configuración corrupta se ignora (fail-open), por lo que sigue sin ser una defensa frente a manipulación local.
- Retardo creciente en la pantalla de bloqueo tras intentos fallidos (hasta 3 s), para frenar la fuerza bruta manual.
- El contenido del diario no se monta ni se carga de IndexedDB mientras la app está bloqueada.

**Recomendaciones.** Para datos de salud mental, la protección real frente a acceso físico es la cuenta de Windows + BitLocker; a futuro, considerar cifrado de datos en reposo (por ejemplo con una clave derivada de la contraseña maestra), opción de bloqueo automático por inactividad y exigir contraseña de más longitud en lugar de PIN de 4 dígitos.

### M-04 — Media — Clave de OpenAI en `localStorage` en claro (aceptado con recomendación)

**Descripción.** `mybitacora.openaiKey` se guarda en `localStorage` sin cifrar. Se envía directamente a `https://api.openai.com/v1/audio/transcriptions`; la CSP solo permite conexiones a ese dominio además del propio IPC.

**Impacto.** Cualquier proceso local con acceso al perfil de WebView2, o una hipotética XSS en el origen de la app, podría leer la clave y consumir el saldo de OpenAI. No se incluye en las copias de seguridad. En la app de escritorio release no se habilitan DevTools y la CSP bloquea scripts inline/externos, lo que reduce la superficie.

**Remediación recomendada.** Guardar la clave en el almacén de credenciales del sistema (por ejemplo `tauri-plugin-stronghold` o el Administrador de credenciales de Windows) en lugar de `localStorage`, y mostrar un aviso claro de que el audio se envía a OpenAI al activar la función.

### M-05 — Media — Protección de la clave privada de actualizaciones (aceptado con recomendación)

**Descripción.** La clave privada minisign está en `%USERPROFILE%\.tauri\mybitacora.key` sin contraseña y como secreto `TAURI_SIGNING_PRIVATE_KEY` en GitHub. La clave pública está fijada en `tauri.conf.json` y coincide con la privada. `requireSignedVersion: true` y `allowDowngrades` por defecto (`false`) están activos.

**Impacto.** Quien obtenga la clave privada y acceso de escritura al repositorio o al perfil local podría firmar un instalador malicioso que las apps existentes aceptarían como actualización legítima. El repositorio no contiene la clave y `.gitignore` ahora bloquea `*.key`, `*.pfx`, `*.p12`, `*.pem` y `.tauri/`.

**Remediación recomendada.** Proteger la clave con contraseña (y guardar `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` como secreto), mantener una copia offline cifrada, activar 2FA en GitHub, restringir la cuenta y valorar un HSM o firma en la nube. Rotar la clave solo implicaría una reinstalación manual en los usuarios existentes.

### M-06 — Media — Cadena de suministro y configuración de CI (parcialmente corregido)

**Descripción y estado.**

- Acciones de GitHub fijadas por SHA (`actions/checkout`, `actions/setup-node`, `Swatinem/rust-cache`, `tauri-apps/tauri-action`), `GITHUB_TOKEN` con permiso por defecto de solo lectura y `contents: write` solo en el workflow de release: correcto.
- La instalación de Rust usaba `stable` sin fijar versión. **Corregido:** ahora se fija `1.100.1` (coincide con la toolchain local y con `rust-version = 1.94`).
- El repositorio no tenía protección de rama `main`, ni rulesets, ni protección de etiquetas. **Recomendación:** crear un ruleset que exija revisión/estado de CI y proteger las etiquetas `v*`; el propietario actual es el único colaborador.
- Se ha activado **private vulnerability reporting** y **`sha_pinning_required`** durante la auditoría. El intento de activar `secret_scanning_non_provider_patterns` y `secret_scanning_validity_checks` no surtió efecto con el token actual; se recomienda activarlos en la interfaz de GitHub.
- No hay CodeQL/code scanning ni `cargo audit`/`npm audit` automáticos en CI. **Recomendación:** añadir análisis de dependencias Rust con `cargo-audit` y ejecutar `npm audit --omit=dev` en CI.
- Secret scanning, push protection y Dependabot security updates están activados; no hay alertas abiertas. Solo existe un colaborador (el propietario), un secreto (`TAURI_SIGNING_PRIVATE_KEY`), sin hooks, deploy keys ni invitaciones pendientes.

### B-01 — Baja — Endurecimiento de navegación y CSP (riesgo bajo aceptado)

- `on_navigation` en producción permite `https://tauri.localhost` y también `tauri://localhost`. Solo se sirve contenido propio, pero podría restringirse al origen HTTPS para reducir la superficie.
- En desarrollo se permite cualquier `http/https` en `localhost`/`127.0.0.1` y `devCsp` incluye `'unsafe-eval'`, `'unsafe-inline'` y `ws://localhost`. Solo afecta a builds de desarrollo; la CSP de producción es estricta (`script-src 'self'`, `object-src 'none'`, `frame-src 'none'`, `base-uri 'self'`, `connect-src` limitado a IPC y `api.openai.com`).
- `style-src` permite `'unsafe-inline'` porque React usa estilos inline en barras de progreso y gráficas; no permite scripts inline.
- El plugin `opener` está restringido a `https://github.com/eleutor/mybitacora/releases/*` y no se concede `open_path` ni `reveal_item_in_dir`.

### B-02 — Baja — Copias de seguridad sin cifrar ni firmar

**Descripción.** Las copias exportadas son JSON con días, notas, audios y fotos en base64, sin cifrado ni firma. Quedan bajo control del usuario, pero cualquier persona con acceso al archivo puede leer el diario completo.

**Recomendación.** Documentar que las copias contienen datos sensibles, guardarlas en un lugar seguro y, si se desea, añadir cifrado opcional con contraseña (WebCrypto AES-GCM + PBKDF2) y verificación de integridad.

### B-03 — Baja — Servicios externos opcionales y privacidad

- La transcripción con IA (si el usuario añade una clave de OpenAI) envía el audio a `api.openai.com`; es una acción explícita del usuario y está indicada en Ajustes y el README.
- El dictado en vivo usa la Web Speech API del navegador; según el navegador, el reconocimiento puede procesarse en sus servidores. No se usa en escritorio WebView2 si no está disponible.
- No hay analítica, telemetría ni cuentas. Las únicas conexiones de red son la comprobación de actualizaciones (GitHub), la descarga del instalador si el usuario la pide y la API de OpenAI si se configura.
- WebView2 y el propio Windows pueden tener sus propias políticas de privacidad/telemetría ajenas a la app.

### B-04 — Baja — Ausencia de pruebas automatizadas y de análisis estático de seguridad

No hay tests unitarios/e2e ni linter configurados; `npm run build` ejecuta TypeScript estricto. No hay fuzzing del importador de copias ni pruebas de CSP/XSS. Se recomienda añadir pruebas de regresión para el bloqueo, el importador y el actualizador.

### B-05 — Informativa — Modelo de datos y almacenamiento local

- IndexedDB se guarda en el perfil de WebView2 de cada usuario de Windows (`%LOCALAPPDATA%\com.mybitacora.desktop`), separado de la carpeta de instalación. La app usa `https://tauri.localhost` (`use_https_scheme(true)`) para tener contexto seguro; cambiar el esquema o el identificador movería los datos.
- No hay cifrado en reposo: la protección es la cuenta de Windows y, si se activa, BitLocker.
- El plugin `single-instance` evita dos instancias concurrentes sobre la misma base de datos.
- No se ha encontrado `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function` ni inserción de HTML no escapado; React escapa todo el texto y atributos. Las URLs externas solo se construyen a partir de versiones codificadas con `encodeURIComponent`.

## Controles positivos verificados

- **Aislamiento Tauri:** sin `withGlobalTauri`; permisos mínimos (`core:default`, `updater:default`, `process:default`, `opener` con alcance a releases de GitHub); sin plugins de sistema de archivos, shell, HTTP ni diálogo; una sola ventana.
- **Contexto seguro y permisos:** `use_https_scheme(true)`; permiso de micrófono concedido únicamente en `on_permission_request` y denegado el resto; navegación restringida al contenido propio.
- **CSP de producción:** `default-src 'self'`, sin `unsafe-eval` ni scripts inline, `object-src`/`frame-src` bloqueados, `connect-src` limitado a IPC local y OpenAI.
- **Actualizaciones firmadas:** minisign + clave pública fijada + `requireSignedVersion: true`; endpoint HTTPS de GitHub; `latest.json` generado por el workflow con la firma sobre el instalador; nota de versión mostrada como texto.
- **Instalador:** hook NSIS acotado y determinista para esperar a que el Gestor de reinicio libere el ejecutable; sin comandos de shell ni entradas de usuario.
- **Frontend:** sin superficies XSS conocidas; hash routing restringido a cuatro rutas; descarga de blobs mediante `URL.createObjectURL`; no se cargan fuentes, scripts ni imágenes remotas.
- **Dependencias:** `npm audit` sin vulnerabilidades (9 dependencias de producción, 128 de desarrollo); `package-lock.json` y `Cargo.lock` versionados; acciones de CI fijadas por SHA.
- **GitHub:** secret scanning y push protection activos, Dependabot security updates activos, sin alertas abiertas, sin colaboradores externos, sin hooks/claves de despliegue; private vulnerability reporting y SHA pinning activados durante la auditoría.
- **Secretos:** la clave privada de firma no está en el repositorio; `.gitignore` ampliado para llaves y certificados.

## Plan de remediación priorizado

1. **Inmediato:** mantener 2FA en GitHub; proteger/backup de `mybitacora.key`; comprobar que las versiones publicadas llevan las correcciones 1.3.0.
2. **Corto plazo:** activar reglas de protección de `main` y etiquetas `v*`; activar los dos ajustes de secret scanning pendientes; añadir `cargo audit`/`npm audit` y CodeQL a CI; valorar guardar la clave de OpenAI en el llavero del sistema.
3. **Medio plazo:** firma Authenticode mediante SignPath Foundation o Microsoft Store/MSIX; bloqueo automático por inactividad y, si el modelo de amenaza lo exige, cifrado en reposo de los datos y copias de seguridad.
4. **Largo plazo:** pruebas automatizadas de seguridad y revisión externa antes de distribución masiva.

## Archivos modificados por esta auditoría

- `src/lib/backup.ts` — importador seguro y validado.
- `src/components/SettingsModal.tsx` — borrado de la clave de OpenAI al limpiar datos.
- `src/lib/lock.ts`, `src/components/LockScreen.tsx` — endurecimiento del bloqueo.
- `src/lib/i18n.ts` — mensajes nuevos (ES/GL).
- `.gitignore` — exclusión de llaves y certificados.
- `.github/workflows/release.yml` — versión de Rust fijada.
- `SECURITY_AUDIT.md` — este informe.
