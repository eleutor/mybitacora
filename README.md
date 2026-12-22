<img src="assets/icon.svg" width="64" height="64" alt="">

# Mi Bitácora

Un rincón tranquilo para soltar el día y para dejar lo que piensas cuando aparece. Puedes apuntar un **pensamiento o reflexión** en cualquier momento, sin rellenar un día ni valorarlo, y también escribir o grabar cómo te ha ido, rescatar **algo bueno del día** y guardar las **fotos** que lo representan. Todo se queda en tu equipo, sin cuentas, sin servidor y sin dinámicas que busquen que pases más tiempo en la app.

Disponible como **aplicación web** y como **aplicación de escritorio instalable para Windows** (Tauri 2). La versión de escritorio usa el WebView2 que ya trae Windows, consume pocos recursos y comprueba si hay actualizaciones firmadas para avisarte con calma. La interfaz está disponible en **español y galego**, con una apariencia serena y sin ruido visual.

**Descargar la app de escritorio:** [github.com/eleutor/mybitacora/releases/latest](https://github.com/eleutor/mybitacora/releases/latest) → archivo `Mi Bitácora_*_x64-setup.exe`. Es un instalador para tu usuario de Windows (no pide administrador); tus datos se quedan solo en tu equipo.

## Funcionalidades

- **Hoy**: saludo según la hora del día, una **captura rápida de pensamientos** («¿Qué tienes en la cabeza?», texto o voz, sin campos obligatorios) y un ritual sencillo:
  - **¿Qué tal ha ido el día?** Valoración con 5 caritas (😞 Día muy difícil → 😄 Gran día) y un resumen breve opcional.
  - **Lo que has guardado hoy**: notas escritas o audios grabados con su transcripción.
  - **Algo bueno del día**: un espacio cálido con una pregunta amable que cambia cada día («Otra idea» muestra otra). No tiene que ser nada grande.
  - **Fotos del día**: sube una o varias fotos (también arrastrándolas), velas a pantalla completa, pásalas con las flechas y quítalas cuando quieras.
- **Pensamientos**: flujo cronológico de todos los pensamientos y reflexiones (notas y audios) agrupados por día, con búsqueda, filtro de notas/audios, edición y borrado. Es el sitio para dejar una idea o reflexión de un día cualquiera, sin valoración ni resumen.
- **Diario**: todos los días guardados agrupados por mes, con búsqueda (notas, transcripciones, fotos, momentos buenos), filtros por valoración y acceso al detalle de cada día para editar o borrar.
- **Calendario**: vista mensual con colores según la valoración, resumen breve de cada día, puntos para notas/audios/fotos, media y totales del mes. Pulsa cualquier día para abrirlo.
- **Estadísticas**: sin prisas ni competiciones. Media de tus días, distribución de valoraciones, cómo has ido sintiendo los días (30 días / 90 días / año), días de la semana, cosas buenas rescatadas, fotos y tiempo hablado. Sin rachas ni notificaciones.
- **Ajustes**: tema claro/oscuro/sistema, idioma español/galego, bloqueo de acceso con PIN o contraseña, transcripción con IA opcional (clave de OpenAI), comprobar e instalar actualizaciones (en escritorio), exportar e importar copia de seguridad (incluye audios y fotos) y borrar todos los datos.
- **Apariencia zen**: paleta de papel y salvia, tipografía serif suave en los títulos, menos sombras, bordes finos y movimiento discreto. Pensada para acompañar sin estimular de más.

## Un recordatorio

Mi Bitácora es una herramienta personal de reflexión y no sustituye la ayuda de un profesional de la salud mental. Si estás pasando por un momento difícil, hablar con alguien de confianza o con un profesional puede ayudarte.

## Idioma (español / galego)

En **Ajustes → Idioma** puedes cambiar toda la interfaz entre español y galego. El cambio es inmediato y se recuerda en este dispositivo: se traducen la navegación, los textos de Hoy, Diario, Calendario y Estadísticas, las valoraciones, las preguntas de «Algo bueno del día», los avisos y también las fechas y la transcripción (el dictado en vivo usa `gl-ES` y la transcripción con IA usa `gl` cuando eliges galego).

## Bloqueo de acceso (PIN o contraseña)

En **Ajustes → Bloqueo de acceso** puedes activar un **PIN de 4 a 8 dígitos** o una **contraseña de al menos 6 caracteres**:

- Al abrir la aplicación (o al recargarla) aparece una pantalla de bloqueo antes de cargar tus datos; no se muestra nada del diario hasta introducir el PIN o la contraseña.
- Mientras está desbloqueada, el botón del candado en la cabecera (y **Bloquear ahora** en Ajustes) vuelve a bloquearla al instante.
- El PIN o la contraseña **no se guardan en claro**: se guarda solo un hash derivado con **PBKDF2-SHA256** (210 000 iteraciones y sal aleatoria) mediante Web Crypto.
- Para cambiar o quitar el bloqueo hay que introducir el PIN o contraseña actual.
- **Importante**: el bloqueo protege el acceso desde la app, pero **no cifra** los datos guardados en IndexedDB ni sustituye la contraseña de Windows/BitLocker. Si olvidas el PIN o la contraseña no hay recuperación desde la app (para más protección, usa la contraseña de tu cuenta de Windows y activa BitLocker).

## Aplicación móvil (PWA para Android e iPhone)

La misma aplicación web se publica como **PWA instalable** en GitHub Pages:

**https://eleutor.github.io/mybitacora/**

- **Android (Chrome/Edge):** abre el enlace y pulsa **Instalar aplicación** o el menú **⋮ → Añadir a pantalla de inicio**. Se abre a pantalla completa, sin barra del navegador, y funciona sin conexión tras la primera carga.
- **iPhone/iPad (Safari):** abre el enlace, pulsa **Compartir → Añadir a pantalla de inicio**. Se abre como app independiente.
- **Actualizaciones:** la PWA se actualiza sola al recargar (el service worker descarga la versión nueva); no hay instalador ni que descargar APK. En el escritorio móvil la app queda instalada con su icono y nombre.
- **Datos:** se guardan solo en el navegador/dispositivo (IndexedDB), separados por dispositivo y navegador. Para pasar tu bitácora del PC al móvil (o entre móviles), exporta una copia desde **Ajustes → Tus datos → Exportar copia** e impórtala en el destino. La clave de OpenAI no viaja en la copia; si quieres transcripción con IA en el móvil, vuelve a introducirla en Ajustes.
- **Micrófono:** funciona en Android Chrome/Edge y en iOS Safari actualizado (la PWA se sirve por HTTPS); si no hay dictado en vivo, el audio se guarda y la transcripción se escribe a mano o se hace con Whisper/OpenAI.
- **Instalar como app nativa de tienda (opcional):** Tauri 2 permite empaquetar la misma base como app Android (APK/AAB) mediante `tauri android` y publicarla en Google Play (cuenta de desarrollador de pago único) o distribuir el APK firmado; iOS nativo requiere macOS/Xcode y cuenta de Apple Developer. La PWA evita esos requisitos y funciona ya en ambos sistemas.

## Aplicación de escritorio (Windows)

- **Instalación por usuario**, sin permisos de administrador (`installMode: currentUser`).
- Requiere Windows 10/11 y el runtime **WebView2** (incluido en Windows 11; el instalador descarga el bootstrapper si falta, por lo que conviene tener internet durante la instalación).
- Cada usuario de Windows tiene su propia bitácora: los datos (IndexedDB, tema y clave opcional) se guardan en su perfil, dentro de `%LOCALAPPDATA%\com.mybitacora.desktop`. No se comparten entre usuarios ni salen del equipo.
- **Actualizaciones**: al abrir la app se comprueba si hay una versión nueva como máximo una vez cada 24 h, sin interrumpir ni mostrar errores si no hay conexión. Si existe, aparece un aviso discreto sobre el contenido con la versión y las notas; puedes pulsar **Más tarde** o **Instalar y reiniciar**. También puedes comprobarlo a mano en **Ajustes → Aplicación y actualizaciones**.
  - Las actualizaciones se descargan desde el canal oficial de GitHub Releases y se verifican con **firma digital (minisign)** usando la clave pública incluida en la app antes de instalarse. Si la firma no es válida, no se instala.
  - En Windows la instalación usa el modo pasivo del instalador NSIS: muestra una barra de progreso, cierra la app y la vuelve a abrir al terminar. Tus datos no se tocan.
  - El instalador incluye un hook NSIS (`src-tauri/windows/hooks.nsh`) que, en modo actualización, espera hasta 10 s a que la versión anterior termine de cerrarse y el Gestor de reinicio de Windows deje de ver el ejecutable en uso. Así se evita que la actualización se aborte y la app quede cerrada sin volver a abrirse (carrera conocida del Gestor de reinicio en Tauri 2.12+).
  - Cuando hay una actualización disponible, tanto el aviso como **Ajustes → Aplicación y actualizaciones** muestran un botón **Descargar instalador** que abre en el navegador la descarga directa del `.exe` de esa versión en GitHub Releases. Al ejecutarlo se instala sobre la versión anterior en `%LOCALAPPDATA%\Mi Bitácora` **sin borrar los datos**, que viven aparte en `%LOCALAPPDATA%\com.mybitacora.desktop`; aun así, conviene exportar una copia antes de actualizar o desinstalar. El botón usa el plugin `opener` con permiso limitado a las URLs de releases de `eleutor/mybitacora`.
  - **Smart App Control**: si está activado en Windows, bloquea los instaladores y ejecutables nuevos sin firma Authenticode (incluido el descargado manualmente). Para que las actualizaciones funcionen con SAC activado hay que firmar la app con un certificado de una CA del Microsoft Trusted Root Program (por ejemplo, vía SignPath Foundation, Certum o Azure Artifact Signing) o desactivar SAC en ese equipo.
  - No hay notificaciones del sistema, ni sondeos en segundo plano, ni comprobaciones mientras la app está cerrada.
- **Micrófono**: la ventana carga la app en un contexto seguro (`https://tauri.localhost`) para que funcionen la grabación y el almacenamiento persistente. La app solo concede permiso de micrófono al WebView; si Windows lo bloquea, verás un aviso y podrás activarlo en **Configuración → Privacidad y seguridad → Micrófono**.
- **Red**: la app solo habla con su propio contenido empaquetado, con el endpoint de actualizaciones y, si tú lo activas con tu clave, con la API de OpenAI para transcribir. No hay analítica ni telemetría.
- **Desinstalar** no borra automáticamente los datos locales. Si quieres eliminarlos, usa **Ajustes → Borrar todos mis datos** antes de desinstalar o borra la carpeta `%LOCALAPPDATA%\com.mybitacora.desktop`.
- La separación por usuario es la del propio Windows: quien inicie sesión con tu cuenta de Windows puede abrir la app y ver tu bitácora. Para más protección, protege tu cuenta con contraseña/PIN, activa el cifrado de disco (BitLocker) y, si quieres una barrera adicional dentro de la app, activa el bloqueo con PIN o contraseña en Ajustes.

> **Nota sobre Windows SmartScreen / Control de aplicaciones inteligente**: las firmas de actualización de Tauri no son una firma Authenticode de editor. Un instalador sin certificado de firma de código puede mostrar un aviso de SmartScreen o, en equipos con Control de aplicaciones inteligente (Smart App Control) activado, ser bloqueado. Para distribución pública conviene firmar el instalador con un certificado de firma de código.

## Transcripción de voz

1. **Dictado en vivo** (Chrome, Edge y Safari): se transcribe mientras hablas usando la Web Speech API (`es-ES`). No requiere configuración. Puede no estar disponible en el WebView de la app de escritorio.
2. **Transcripción con IA (opcional)**: si en Ajustes añades una clave de OpenAI y el dictado en vivo no está disponible o no produce texto, el audio se envía directamente a la API de Whisper. La clave se guarda solo en tu equipo/navegador y nunca se incluye en las copias de seguridad.
3. En cualquier caso, antes de guardar puedes revisar y editar la transcripción, y después editarla desde la tarjeta de la entrada o añadirla a mano si no se transcribió.

> La grabación necesita un contexto seguro: `http://localhost` o HTTPS en la web, y `https://tauri.localhost` en escritorio. En Firefox y en la app de escritorio sin dictado en vivo, la transcripción se escribe a mano o se usa la opción de IA.

## Tus datos y tus fotos

- Todo (notas, valoraciones, audios y fotos) se guarda localmente en **IndexedDB** en este navegador o en el perfil de la app de escritorio. No hay servidor ni cuentas.
- Las fotos grandes se reducen a un máximo de 1920 px y se recomprimen a JPEG para ocupar menos espacio; las pequeñas se guardan tal cual.
- **Exportar copia** genera un JSON con días, entradas, audios y fotos en base64; **Importar copia** sustituye los datos actuales. Puede ser un archivo grande si tienes muchas fotos.
- Cambiar de navegador, borrar los datos del sitio o desinstalar/limpiar los datos de la app implica perder la información si no has exportado una copia.
- La **clave de OpenAI** se guarda aparte (en `localStorage`), no se exporta, no se comparte con el actualizador y se elimina al pulsar **Borrar todos mis datos**.
- La **auditoría de seguridad** de la app, la configuración Tauri y la cadena de publicación está en [SECURITY_AUDIT.md](SECURITY_AUDIT.md).

## Desarrollo web

```bash
npm install
npm run dev      # servidor de desarrollo
npm run build    # comprobación de tipos + build de producción en dist/
npm run preview  # sirve la build de producción
```

Stack: React 19, TypeScript, Vite e IndexedDB (`idb`). Sin backend. El build de producción usa rutas relativas (`base: './'`) y se publica en GitHub Pages con `.github/workflows/pages.yml` en cada push a `main`; incluye `manifest.webmanifest`, iconos PWA y un service worker (`public/sw.js`) para funcionar sin conexión.

## Desarrollo de escritorio

Requisitos: Node 20.19+ (o 22.12+), Rust estable y, en Windows, los enlaces de Visual Studio (MSVC) o la toolchain GNU de Rust.

```bash
npm run desktop:dev        # desarrollo con recarga (Vite + Tauri)
npm run desktop:build:win  # instalador NSIS en src-tauri/target/release/bundle/nsis/
npm run desktop:icon       # regenerar iconos desde assets/icon.svg
```

- La primera compilación de Rust descarga y compila dependencias; las siguientes son incrementales.
- `npm run desktop:build` usa el target por defecto y `desktop:build:win` fuerza solo el instalador NSIS (el que entiende el actualizador en Windows).
- Para generar los artefactos firmados en local, define `TAURI_SIGNING_PRIVATE_KEY` con la ruta o el contenido de `mybitacora.key` antes de compilar (en PowerShell: `$env:TAURI_SIGNING_PRIVATE_KEY = "$env:USERPROFILE\.tauri\mybitacora.key"`). En GitHub Actions se pasa como secreto.
- La configuración está en `src-tauri/tauri.conf.json` (ventana, CSP, permisos, updater) y `src-tauri/capabilities/default.json` (solo `core:default`, `updater:default` y `process:default`).
- En `src-tauri/src/lib.rs` se crea la ventana `main` con `use_https_scheme(true)`, permiso de micrófono limitado a `Microphone`, navegación restringida al contenido propio, instancia única y el manejador nativo de arrastre desactivado para que funcione la zona de fotos.
- Si Windows tiene **Control de aplicaciones inteligente (Smart App Control)** activado, puede bloquear la ejecución de binarios compilados localmente (incluidos los scripts de compilación de Cargo). En ese caso hay que compilar en GitHub Actions o valorar desactivarlo en Windows (desactivarlo no se puede revertir sin restablecer el sistema).

### Publicar y firmar actualizaciones

El endpoint de actualizaciones apunta al repositorio público `eleutor/mybitacora`:
`https://github.com/eleutor/mybitacora/releases/latest/download/latest.json`. Si cambias de repositorio, ejecuta:

```bash
npm run desktop:set-updater -- propietario/repositorio
```

El repositorio debe ser **público** para que la app instalada pueda consultar `latest.json` y descargar el instalador sin credenciales. El código y los binarios son públicos, pero **tus datos nunca salen de tu equipo** y la clave privada de firma no está en el repositorio.

**Seguridad de las actualizaciones**

- La app incluida solo acepta actualizaciones cuya firma **minisign** coincida con la clave pública de `src-tauri/tauri.conf.json`. Si alguien manipula el instalador, la firma deja de ser válida y no se instala.
- `requireSignedVersion: true` exige además que la firma incluya la versión firmada, de modo que no se pueda sustituir el `latest.json` por otro que anuncie una versión nueva apuntando a un instalador antiguo legítimo (ataque de degradación).
- El workflow fija las acciones de GitHub a un commit concreto (no a etiquetas mutables) y solo el paso de compilación recibe el secreto de firma. Están activados el escaneo de secretos con protección contra pushes, las alertas de Dependabot y las actualizaciones de seguridad automáticas.
- El repositorio solo contiene código y configuración pública: la clave privada está cifrada como secreto de Actions y la clave de OpenAI (si la usas) se guarda solo en el equipo de cada usuario.

**Claves de firma**

- La clave pública ya está incluida en `src-tauri/tauri.conf.json` y corresponde a la privada generada en `%USERPROFILE%\.tauri\mybitacora.key` de este equipo. **No subas la clave privada al repositorio**: ya está guardada como secreto `TAURI_SIGNING_PRIVATE_KEY` en GitHub (`Settings → Secrets and variables → Actions`) y conserva una copia de seguridad offline.
- Si generas una clave nueva con `npx tauri signer generate -w ~/.tauri/mybitacora.key`, actualiza `plugins.updater.pubkey` en `tauri.conf.json` con el contenido de `mybitacora.key.pub`. Si usas contraseña, añade también el secreto `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`.
- Si pierdes la clave privada, las instalaciones existentes no podrán verificar futuras actualizaciones y habrá que reinstalar la app.

**Publicar una versión**

1. Sube la misma versión en `package.json`, `src-tauri/Cargo.toml` y `src-tauri/tauri.conf.json` (por ejemplo `1.1.0`).
2. Haz commit y crea una etiqueta: `git tag v1.1.0 && git push origin v1.1.0`.
3. El workflow `.github/workflows/release.yml` compila el instalador NSIS en Windows, genera los artefactos firmados (`*.exe.sig` y `latest.json`) y crea una **release en borrador**. También puede lanzarse a mano desde Actions.
4. Revisa la release y publícala. Hasta que no se publique, `/releases/latest/download/latest.json` no la ofrece a las apps instaladas. Si ya existía una release publicada anterior, las apps verán la nueva en cuanto esté publicada.

`latest.json` lo genera `tauri-action` con la URL del instalador y su firma; la app verifica esa firma (y que la versión firmada coincida) contra la clave pública incluida antes de instalar. Sin el secreto de firma, el workflow falla a propósito.

**Seguridad y límites**: el código se publica en un repositorio público y cualquier persona puede auditar cómo se construye el instalador, pero las actualizaciones solo se aceptan si están firmadas con tu clave privada. Esto protege frente a instaladores manipulados o degradaciones; no sustituye una firma Authenticode de editor, por lo que SmartScreen puede mostrar un aviso la primera vez que se ejecuta el instalador.

## Estructura

```
src/
  App.tsx                 navegación (hash), tema y layout
  views/                  Hoy, Pensamientos, Diario, Calendario, Estadísticas
  components/             editor del día, compositor de notas/audios, algo bueno, fotos, visor,
                          ajustes y aviso de actualización…
  context/JournalContext  estado y persistencia del diario (días, entradas, audios y fotos)
  hooks/                  grabación/transcripción, campos con autoguardado, carga de fotos,
                          modales y actualizador (useUpdater)
  lib/                    base de datos, fechas, estadísticas, imágenes, copias de seguridad…
  styles.css              estilos (tema claro/oscuro, responsive)
src-tauri/                app de escritorio Tauri 2 (Rust, configuración, permisos e iconos)
scripts/                  utilidades de publicación (endpoint del actualizador)
.github/workflows/        compilación y release firmada para Windows
```
