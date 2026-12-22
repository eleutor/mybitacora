import { useCallback, useSyncExternalStore } from 'react';

const LANGUAGE_STORAGE = 'mybitacora.language';

export type Language = 'es' | 'gl';

export const LANGUAGES: { value: Language; label: string }[] = [
  { value: 'es', label: 'Español' },
  { value: 'gl', label: 'Galego' },
];

const es = {
  'app.tagline': 'Tus días y lo que piensas',
  'app.brandAria': 'Mi Bitácora, ir a hoy',
  'nav.aria': 'Secciones',
  'nav.today': 'Hoy',
  'nav.thoughts': 'Pensamientos',
  'nav.thoughtsShort': 'Pensar',
  'nav.diary': 'Diario',
  'nav.calendar': 'Calendario',
  'nav.stats': 'Estadísticas',
  'nav.statsShort': 'Stats',
  'topbar.themeToLight': 'Cambiar a tema claro',
  'topbar.themeToDark': 'Cambiar a tema oscuro',
  'topbar.themeLight': 'Tema claro',
  'topbar.themeDark': 'Tema oscuro',
  'topbar.settingsAria': 'Abrir ajustes',
  'topbar.settings': 'Ajustes',
  'topbar.lockNow': 'Bloquear ahora',
  'loading': 'Cargando tu bitácora…',
  'common.close': 'Cerrar',
  'common.cancel': 'Cancelar',

  'lock.eyebrow': 'Acceso privado',
  'lock.title': 'Mi Bitácora está bloqueada',
  'lock.subtitlePin': 'Introduce tu PIN para entrar.',
  'lock.subtitlePassword': 'Introduce tu contraseña para entrar.',
  'lock.labelPin': 'PIN',
  'lock.labelPassword': 'Contraseña',
  'lock.submit': 'Desbloquear',
  'lock.unlocking': 'Comprobando…',
  'lock.errorPin': 'PIN incorrecto. Inténtalo de nuevo.',
  'lock.errorPassword': 'Contraseña incorrecta. Inténtalo de nuevo.',
  'lock.errorGeneric': 'No se pudo comprobar el bloqueo. Inténtalo de nuevo.',
  'lock.hint': 'Tus datos siguen guardados solo en este dispositivo.',

  'settings.title': 'Ajustes',
  'settings.care.title': 'Cuidado de ti',
  'settings.care.text':
    'Mi Bitácora es un espacio personal para soltar el día y mirar atrás con calma. No es una app para estar más tiempo en el móvil ni sustituye la ayuda de un profesional de la salud mental. Si estás pasando por un momento difícil, hablar con alguien de confianza o con un profesional puede ayudarte.',
  'settings.appearance.title': 'Apariencia',
  'settings.appearance.themeAria': 'Tema',
  'theme.light': 'Claro',
  'theme.dark': 'Oscuro',
  'theme.system': 'Sistema',
  'settings.language.title': 'Idioma',
  'settings.language.aria': 'Idioma de la aplicación',
  'settings.language.hint':
    'Elige el idioma de la interfaz. Las fechas y la transcripción también se adaptan.',
  'settings.lock.title': 'Bloqueo de acceso',
  'settings.lock.hint':
    'Añade un PIN o una contraseña para que tengas que introducirlo cada vez que abras la app.',
  'settings.lock.typeAria': 'Tipo de bloqueo',
  'settings.lock.optionPin': 'PIN',
  'settings.lock.optionPassword': 'Contraseña',
  'settings.lock.pinField': 'PIN (4 a 8 dígitos)',
  'settings.lock.passwordField': 'Contraseña (mínimo 6 caracteres)',
  'settings.lock.confirmField': 'Repite el {type}',
  'settings.lock.currentField': 'Introduce tu {type} actual',
  'settings.lock.activate': 'Activar bloqueo',
  'settings.lock.save': 'Guardar bloqueo',
  'settings.lock.remove': 'Quitar bloqueo',
  'settings.lock.lockNow': 'Bloquear ahora',
  'settings.lock.active': 'Bloqueo activado con {type}.',
  'settings.lock.saved': 'Bloqueo guardado.',
  'settings.lock.disabled': 'Bloqueo desactivado.',
  'settings.lock.errPinFormat': 'El PIN debe tener entre 4 y 8 dígitos.',
  'settings.lock.errPasswordShort': 'La contraseña debe tener al menos 6 caracteres.',
  'settings.lock.errMismatch': 'Los dos valores no coinciden.',
  'settings.lock.errWrong': 'El {type} actual no es correcto.',
  'settings.lock.errGeneric': 'No se pudo guardar el bloqueo. Inténtalo de nuevo.',
  'settings.lock.important':
    'El bloqueo protege el acceso desde la app, pero no cifra los datos guardados en el dispositivo. Si olvidas el PIN o la contraseña, no hay forma de recuperarlo desde la app; para más protección, usa la contraseña de Windows y BitLocker.',
  'lockType.pin': 'PIN',
  'lockType.password': 'contraseña',
  'lockType.passwordCap': 'Contraseña',
  'settings.ai.title': 'Transcripción con IA (opcional)',
  'settings.ai.hint':
    'El dictado en vivo usa el reconocimiento de voz del navegador cuando está disponible. Si quieres transcripción automática cuando no lo esté (por ejemplo, en la app de escritorio) o de más calidad, añade una clave de OpenAI: los audios se enviarán directamente a la API de Whisper.',
  'settings.ai.keyLabel': 'Clave API de OpenAI',
  'settings.ai.show': 'Ver',
  'settings.ai.hide': 'Ocultar',
  'settings.ai.save': 'Guardar',
  'settings.ai.saved':
    'Clave guardada en {place}. Se usará para transcribir tus audios.',
  'settings.ai.removed': 'Clave eliminada. Ya no se usará transcripción con IA.',
  'settings.ai.keyHint':
    'La clave se guarda solo en {place}. También puedes usar el dictado del navegador (si está disponible) y corregir la transcripción a mano.',
  'place.device': 'este equipo',
  'place.browser': 'este navegador',
  'settings.data.title': 'Tus datos',
  'settings.data.hint.desktop':
    'Todo se guarda solo en este equipo, dentro del almacenamiento local de la aplicación (IndexedDB): notas, audios y fotos. Exporta una copia para no perderlo o para llevarlo a otro dispositivo.',
  'settings.data.hint.browser':
    'Todo se guarda en este navegador (IndexedDB): notas, audios y fotos. Exporta una copia para no perderlo o para llevarlo a otro dispositivo.',
  'settings.data.export': 'Exportar copia',
  'settings.data.exporting': 'Exportando…',
  'settings.data.exported': 'Copia de seguridad descargada.',
  'settings.data.exportError': 'No se pudo exportar: {error}',
  'settings.data.import': 'Importar copia',
  'settings.data.importing': 'Importando…',
  'settings.data.replace': 'Sustituir mis datos',
  'settings.data.importConfirm':
    'Importar «{name}» sustituirá todos tus datos actuales por los del archivo.',
  'settings.data.imported':
    'Copia importada: {days} días, {entries} entradas y {photos} fotos.',
  'settings.data.importError': 'No se pudo importar: {error}',
  'settings.data.cleared.desktop':
    'Se han borrado todos los datos de este equipo, incluida la clave de OpenAI.',
  'settings.data.cleared.browser':
    'Se han borrado todos los datos de este navegador, incluida la clave de OpenAI.',
  'settings.data.clearError': 'No se pudo borrar: {error}',
  'settings.updates.title': 'Aplicación y actualizaciones',
  'settings.updates.hint.desktop':
    'Versión {version}. Las actualizaciones se descargan desde el canal oficial y se verifican con firma digital antes de instalarse. Solo se comprueba al abrir la app (una vez al día) o cuando tú lo pidas.',
  'settings.updates.hint.web':
    'Versión web {version}. Esta versión se actualiza al recargar la página; las actualizaciones automáticas con aviso están disponibles en la aplicación de escritorio.',
  'settings.updates.check': 'Comprobar actualizaciones',
  'settings.updates.checking': 'Comprobando…',
  'settings.updates.upToDate': 'Estás al día',
  'settings.updates.newVersion': 'Versión {version} disponible',
  'settings.updates.newBadge': 'Nueva',
  'settings.updates.progressAria': 'Progreso de la actualización',
  'settings.updates.dontClose': 'No cierres la aplicación.',
  'settings.updates.retryInstall': 'Reintentar instalación',
  'settings.updates.install': 'Instalar y reiniciar',
  'settings.updates.installHint':
    'Al instalarla, Mi Bitácora se reinicia. Tus datos no se tocan.',
  'settings.danger.title': 'Zona peligrosa',
  'settings.danger.confirm':
    '¿Borrar definitivamente todos los días, notas y audios? No se puede deshacer.',
  'settings.danger.clear': 'Borrar todo',
  'settings.danger.clearing': 'Borrando…',
  'settings.danger.button': 'Borrar todos mis datos',

  'updates.error.check':
    'No se pudo comprobar si hay actualizaciones. Revisa tu conexión e inténtalo de nuevo.',
  'updates.error.install':
    'No se pudo descargar o instalar la actualización. Comprueba tu conexión e inténtalo de nuevo.',
  'updates.progress.installing': 'Instalando la actualización…',
  'updates.progress.restarting': 'Reiniciando Mi Bitácora…',
  'updates.progress.downloadingPct': 'Descargando actualización… {percent} %',
  'updates.progress.downloadingMb': 'Descargando actualización… {mb} MB',
  'updates.progress.downloading': 'Descargando actualización…',
  'updates.progress.dontClose': 'No cierres la aplicación.',
  'updates.manual.download': 'Descargar instalador',
  'updates.manual.downloadTitle': 'Abrir la descarga del instalador en el navegador',
  'updates.manual.hint':
    'Si la instalación automática no funciona, descarga el instalador y ejecútalo: se instalará sobre la versión anterior sin borrar tus datos.',
  'updates.manual.page': 'Ver página de la versión',
  'updates.manual.error': 'No se pudo abrir el enlace de descarga.',
  'updates.banner.aria': 'Actualización disponible',
  'updates.banner.available': 'Nueva versión disponible · v{version}',
  'updates.banner.updating': 'Actualizando Mi Bitácora',
  'updates.banner.defaultNotes':
    'Incluye mejoras y correcciones. Se instalará en unos segundos.',
  'updates.banner.later': 'Más tarde',
  'updates.banner.retry': 'Reintentar',
  'updates.banner.install': 'Instalar y reiniciar',

  'today.eyebrow': 'Tu rincón de hoy',
  'today.night.title': 'Buenas noches',
  'today.night.text':
    'El día llega a su fin. Este es tu momento para soltarlo con calma, sin prisa.',
  'today.morning.title': 'Buenos días',
  'today.morning.text':
    'Empieza con calma. Aquí puedes dejar lo que sientes o rescatar algo bueno de ayer.',
  'today.afternoon.title': 'Buenas tardes',
  'today.afternoon.text':
    'Tómate un respiro. Este es tu rincón para poner en palabras cómo va el día.',

  'rating.1.label': 'Día muy difícil',
  'rating.1.short': 'Muy difícil',
  'rating.2.label': 'Día difícil',
  'rating.2.short': 'Difícil',
  'rating.3.label': 'Día normal',
  'rating.3.short': 'Normal',
  'rating.4.label': 'Buen día',
  'rating.4.short': 'Bueno',
  'rating.5.label': 'Gran día',
  'rating.5.short': 'Genial',
  'rating.picker.aria': 'Valoración del día',
  'rating.picker.removeTitle': 'Pulsa de nuevo para quitar la valoración',

  'day.today': 'Hoy',
  'day.yesterday': 'Ayer',
  'day.diary': 'Diario',
  'day.countsAria': 'Resumen de recuerdos del día',
  'day.rating.title': '¿Qué tal ha ido el día?',
  'day.rating.summaryLabel': 'Resumen del día',
  'day.rating.summaryOptional': '(opcional, para reconocerlo en el calendario)',
  'day.rating.summaryPlaceholder': 'En una frase: ¿cómo recordarías este día?',
  'day.thoughtsAria': 'Tus pensamientos de hoy',
  'day.thoughts.title': 'Cuéntalo a tu manera',
  'day.thoughts.hint': 'Escribe o graba lo que quieras soltar. Es solo tuyo.',
  'day.saved.title': 'Lo que has guardado',
  'day.entries.one': '1 entrada',
  'day.entries.other': '{count} entradas',
  'day.delete.confirm':
    '¿Borrar todo lo de este día? Se eliminarán la valoración, las notas, los audios y las fotos.',
  'day.delete.deleting': 'Borrando…',
  'day.delete.button': 'Borrar este día',
  'day.modalAria': 'Detalle del día',

  'composer.aria': 'Nueva entrada',
  'composer.tabsAria': 'Tipo de entrada',
  'composer.write': 'Escribir',
  'composer.speak': 'Hablar',
  'composer.saved': 'Guardado',
  'composer.placeholder': '¿Qué ha pasado hoy? ¿Cómo te has sentido? Escribe sin filtro…',
  'composer.ctrlEnter': 'Ctrl + Enter para guardar',
  'composer.saving': 'Guardando…',
  'composer.save': 'Guardar',
  'composer.saveError': 'No se pudo guardar la nota. Inténtalo de nuevo.',
  'composer.audioReady': 'Audio listo · {duration}',
  'composer.transcriptLabel': 'Transcripción',
  'composer.transcriptEditable': '(puedes editarla antes de guardar)',
  'composer.transcriptPlaceholder': 'Escribe aquí lo que has dicho…',
  'composer.discard': 'Descartar',
  'composer.saveAudio': 'Guardar audio',
  'composer.saveAudioError': 'No se pudo guardar el audio. Inténtalo de nuevo.',
  'composer.status.preparing': 'Preparando…',
  'composer.status.processing': 'Procesando…',
  'composer.status.recording': 'Grabando',
  'composer.status.microphone': 'Micrófono',
  'composer.status.moment': 'Un momento',
  'composer.livePlaceholder': 'Empieza a hablar… la transcripción aparecerá aquí.',
  'composer.stopAndSave': 'Detener y guardar',
  'composer.startAria': 'Empezar a grabar',
  'composer.micTitle': 'Pulsa el micrófono y habla con calma',
  'composer.micHint.base':
    'Se guardará el audio y su transcripción en {language}.',
  'composer.micHint.liveWithKey':
    ' La transcripción se hará con IA si el dictado en vivo no está disponible.',
  'composer.micHint.liveNoKey':
    ' Si tu navegador no transcribe en vivo, podrás escribirla a mano.',
  'composer.micHint.desktop':
    ' En la app de escritorio no hay dictado en vivo: escribe la transcripción a mano o activa la transcripción con IA.',
  'composer.micHint.noSpeech':
    ' Este navegador no transcribe en vivo: podrás escribir la transcripción a mano.',
  'composer.enableAI': 'Activar transcripción con IA en Ajustes',
  'composer.thoughtPlaceholder': 'Escribe una idea, una reflexión, algo que te ronde…',
  'composer.thoughtSave': 'Guardar pensamiento',
  'composer.thoughtMicTitle': 'Pulsa el micrófono y dilo con calma',
  'composer.thoughtTabsAria': 'Tipo de pensamiento',

  'capture.aria': 'Dejar un pensamiento',
  'capture.eyebrow': 'Un lugar para lo que piensas',
  'capture.title': '¿Qué tienes en la cabeza?',
  'capture.hint':
    'Déjalo aquí, aunque sea una frase suelta. No hace falta que sea sobre hoy ni que tenga sentido.',

  'thoughts.eyebrow': 'Lo que has ido dejando',
  'thoughts.title': 'Pensamientos',
  'thoughts.searchPlaceholder': 'Buscar en tus pensamientos…',
  'thoughts.searchAria': 'Buscar en los pensamientos',
  'thoughts.filterAria': 'Filtrar pensamientos',
  'thoughts.filterAll': 'Todos',
  'thoughts.filterText': 'Notas',
  'thoughts.filterAudio': 'Audios',
  'thoughts.countOne': '1 pensamiento guardado',
  'thoughts.countOther': '{count} pensamientos guardados',
  'thoughts.groupCountOne': '1 pensamiento',
  'thoughts.groupCountOther': '{count} pensamientos',
  'thoughts.emptyTitle': 'Aquí irán apareciendo tus pensamientos',
  'thoughts.emptyText':
    'Deja el primero arriba, cuando quieras. Puede ser una idea, una duda, una reflexión o simplemente lo que tengas en la cabeza.',
  'thoughts.noResults': 'No hay pensamientos que coincidan con tu búsqueda.',
  'thoughts.clearFilters': 'Limpiar filtros',

  'good.aria': 'Algo bueno del día',
  'good.title': 'Algo bueno del día',
  'good.other': 'Otra idea',
  'good.otherTitle': 'Ver otra pregunta',
  'good.placeholder':
    'Aunque el día haya sido difícil, ¿hay algo pequeño que merezca quedarse?',
  'good.hint': 'No tiene que ser nada grande. Un café, una charla, un rayo de sol…',

  'photos.aria': 'Fotos del día',
  'photos.title': 'Fotos del día',
  'photos.hint': 'Las imágenes que mejor representan este día.',
  'photos.add': 'Añadir fotos',
  'photos.saving': 'Guardando…',
  'photos.empty': 'Arrastra aquí tus fotos o pulsa «Añadir fotos».',
  'photos.viewAria': 'Ver foto: {name}',
  'photos.unavailable': 'No disponible',
  'photos.removeAria': 'Quitar foto',
  'photos.removeConfirm': '¿Quitar esta foto?',
  'photos.removeNo': 'No',
  'photos.removeYes': 'Quitar',
  'photos.confirmAria': 'Confirmar quitar foto',
  'photos.skippedOne': 'Se ha ignorado 1 archivo porque no era una imagen válida.',
  'photos.skippedMany':
    'Se han ignorado {count} archivos porque no eran imágenes válidas.',
  'photos.addError': 'No se pudieron guardar las fotos. Inténtalo de nuevo.',
  'photos.removeError': 'No se pudo quitar la foto. Inténtalo de nuevo.',
  'photos.saveOneError':
    'No se pudo guardar una foto. Puede que no quede espacio suficiente en el dispositivo.',
  'photos.saveManyError':
    'No se pudieron guardar todas las fotos. Puede que no quede espacio suficiente en el dispositivo.',

  'entry.audio': 'Audio',
  'entry.note': 'Nota',
  'entry.editTranscript': 'Editar transcripción',
  'entry.editNote': 'Editar nota',
  'entry.deleteAria': 'Eliminar entrada',
  'entry.transcriptPlaceholder': 'Escribe la transcripción…',
  'entry.notePlaceholder': 'Escribe tu nota…',
  'entry.save': 'Guardar',
  'entry.noTranscript': 'Sin transcripción. Pulsa el lápiz para añadirla.',
  'entry.emptyNote': 'Nota vacía.',
  'entry.deleteConfirm': '¿Eliminar esta entrada?',
  'entry.delete': 'Eliminar',

  'audio.unavailable': 'Audio no disponible',
  'audio.play': 'Reproducir audio',
  'audio.pause': 'Pausar audio',
  'audio.position': 'Posición del audio',

  'lightbox.aria': 'Foto del día',
  'lightbox.prev': 'Foto anterior',
  'lightbox.next': 'Foto siguiente',
  'lightbox.loadError': 'No se pudo cargar la foto.',
  'lightbox.loading': 'Cargando foto…',

  'diary.eyebrow': 'Tus días',
  'diary.title': 'Diario',
  'diary.savedOne': '1 día guardado',
  'diary.savedOther': '{count} días guardados',
  'diary.searchPlaceholder': 'Buscar en notas, audios, fotos o momentos buenos…',
  'diary.searchAria': 'Buscar en el diario',
  'diary.filterAria': 'Filtrar por valoración',
  'diary.all': 'Todos',
  'diary.unrated': 'Sin valorar',
  'diary.emptyTitle': 'Aquí irán apareciendo tus días',
  'diary.emptyText':
    'No hay prisa. Cuando quieras, escribe o graba cómo ha ido tu día, guarda una foto o rescata algo bueno de la jornada.',
  'diary.emptyCta': 'Escribir sobre hoy',
  'diary.noResults': 'No hay días que coincidan con tu búsqueda.',
  'diary.clearFilters': 'Limpiar filtros',
  'diary.emptySummaryPhotos': 'Un día guardado en fotos.',
  'diary.emptySummaryEntries': 'Sin resumen. Abre el día para ver lo que guardaste.',
  'diary.emptySummaryRating': 'Solo la valoración del día.',
  'diary.goodPrefix': 'Algo bueno: {text}',
  'diary.noNotesPhotos': 'Sin notas ni fotos',

  'calendar.eyebrow': 'De un vistazo',
  'calendar.title': 'Calendario',
  'calendar.tapHint': 'Pulsa un día para abrirlo',
  'calendar.prevMonth': 'Mes anterior',
  'calendar.nextMonth': 'Mes siguiente',
  'calendar.monthAria': 'Resumen del mes',
  'calendar.avg': 'Media del mes',
  'calendar.ratedOne': 'día valorado',
  'calendar.ratedOther': 'días valorados',
  'calendar.entriesOne': 'entrada',
  'calendar.entriesOther': 'entradas',
  'calendar.audiosOne': 'audio',
  'calendar.audiosOther': 'audios',
  'calendar.today': 'Hoy',
  'calendar.legendAria': 'Leyenda de colores',
  'calendar.legendNote': 'Los puntos indican notas, audios y fotos.',
  'calendar.unrated': 'Sin valorar',
  'calendar.photoOne': 'foto',
  'calendar.photoOther': 'fotos',
  'calendar.goodPrefix': 'Algo bueno: {text}',

  'stats.eyebrow': 'Con calma',
  'stats.title': 'Estadísticas',
  'stats.subtitle': 'Un vistazo amable a tus días',
  'stats.emptyTitle': 'Aún no hay nada que mirar, y está bien',
  'stats.emptyText':
    'Cuando empieces a guardar tus días, aquí verás con calma cómo te has ido sintiendo. No hay prisa ni metas que cumplir.',
  'stats.emptyCta': 'Escribir sobre hoy',
  'stats.range.30': '30 días',
  'stats.range.90': '90 días',
  'stats.range.year': 'Año',
  'stats.avg.eyebrow': 'Media de tus días',
  'stats.avg.captionWith': '{emoji} De media, tus días son «{label}».',
  'stats.avg.captionNone': 'Todavía no has valorado ningún día.',
  'stats.avg.hintNone': 'Valora tus días con las caritas para ver tu media. Sin prisa.',
  'stats.avg.hintOne':
    'Calculada sobre 1 día valorado. No es una competición: es solo una brújula.',
  'stats.avg.hintOther':
    'Calculada sobre {count} días valorados. No es una competición: es solo una brújula.',
  'stats.tile.days': 'Días en tu bitácora',
  'stats.tile.good': 'Cosas buenas rescatadas',
  'stats.tile.entries': '{notes} notas · {audios} audios',
  'stats.tile.photos': 'Fotos guardadas',
  'stats.tile.audioTime': 'Tiempo hablado con calma',
  'stats.trend.title': 'Cómo has ido sintiendo los días',
  'stats.trend.periodAria': 'Periodo',
  'stats.trend.aria': 'Evolución de la valoración del día',
  'stats.trend.empty': 'No hay días valorados en este periodo.',
  'stats.trend.avgLabel': 'media {avg}',
  'stats.dist.title': 'Distribución de días',
  'stats.dist.rated': '{count} valorados',
  'stats.dist.ratedOne': '1 valorado',
  'stats.dist.none': 'Aún no has valorado ningún día.',
  'stats.weekday.title': 'Por día de la semana',
  'stats.weekday.best': 'Mejor: {day} ({avg})',
  'stats.weekday.none':
    'Valora algunos días y, si quieres, descubre qué días suelen sentarte mejor.',
  'stats.weekday.aria': 'Media de valoración por día de la semana',
  'stats.weekday.tooltipValue': '{day}: {avg} de media ({count} días)',
  'stats.weekday.tooltipNone': '{day}: sin datos',

  'recorder.transcribing': 'Transcribiendo con IA…',
  'recorder.warningWhisper':
    'No se pudo transcribir automáticamente: {error}. Puedes escribir la transcripción a mano.',
  'recorder.warningNoSpeech':
    'No se pudo transcribir automáticamente. Puedes escribir la transcripción a mano al guardar.',
  'recorder.error.notAllowed':
    'El navegador no permite la transcripción automática. El audio se guardará igualmente.',
  'recorder.error.unavailable':
    'La transcripción en vivo no está disponible ahora. El audio se guardará igualmente.',
  'recorder.error.unsupported':
    'No se puede grabar audio aquí. Prueba con Chrome, Edge o Safari actualizado.',
  'recorder.error.denied':
    'Permiso de micrófono denegado. Actívalo en los ajustes del sistema (o del navegador) para poder grabar.',
  'recorder.error.notFound': 'No se encontró ningún micrófono disponible.',
  'recorder.error.access':
    'No se pudo acceder al micrófono. Comprueba que está conectado y disponible.',
  'recorder.error.browser': 'Tu navegador no permite grabar audio.',
  'recorder.error.record': 'Hubo un problema durante la grabación.',
  'recorder.error.start': 'No se pudo iniciar la grabación.',

  'backup.readError': 'No se pudo leer el archivo',
  'backup.invalidJson': 'El archivo no es un JSON válido.',
  'backup.invalidBackup': 'El archivo no es una copia de seguridad de Mi Bitácora.',
  'backup.invalidMedia': 'La copia contiene un archivo multimedia no válido.',
  'backup.tooLarge': 'La copia es demasiado grande para importarla en este dispositivo.',
  'date.weekday.0': 'lunes',
  'date.weekday.1': 'martes',
  'date.weekday.2': 'miércoles',
  'date.weekday.3': 'jueves',
  'date.weekday.4': 'viernes',
  'date.weekday.5': 'sábado',
  'date.weekday.6': 'domingo',
};

export type TranslationKey = keyof typeof es;

const gl: Record<TranslationKey, string> = {
  'app.tagline': 'Os teus días e o que pensas',
  'app.brandAria': 'Mi Bitácora, ir a hoxe',
  'nav.aria': 'Seccións',
  'nav.today': 'Hoxe',
  'nav.thoughts': 'Pensamentos',
  'nav.thoughtsShort': 'Pensar',
  'nav.diary': 'Diario',
  'nav.calendar': 'Calendario',
  'nav.stats': 'Estatísticas',
  'nav.statsShort': 'Estat.',
  'topbar.themeToLight': 'Cambiar a tema claro',
  'topbar.themeToDark': 'Cambiar a tema escuro',
  'topbar.themeLight': 'Tema claro',
  'topbar.themeDark': 'Tema escuro',
  'topbar.settingsAria': 'Abrir axustes',
  'topbar.settings': 'Axustes',
  'topbar.lockNow': 'Bloquear agora',
  'loading': 'Cargando a túa bitácora…',
  'common.close': 'Pechar',
  'common.cancel': 'Cancelar',

  'lock.eyebrow': 'Acceso privado',
  'lock.title': 'Mi Bitácora está bloqueada',
  'lock.subtitlePin': 'Introduce o teu PIN para entrar.',
  'lock.subtitlePassword': 'Introduce o teu contrasinal para entrar.',
  'lock.labelPin': 'PIN',
  'lock.labelPassword': 'Contrasinal',
  'lock.submit': 'Desbloquear',
  'lock.unlocking': 'Comprobando…',
  'lock.errorPin': 'PIN incorrecto. Inténtao de novo.',
  'lock.errorPassword': 'Contrasinal incorrecto. Inténtao de novo.',
  'lock.errorGeneric': 'Non se puido comprobar o bloqueo. Inténtao de novo.',
  'lock.hint': 'Os teus datos seguen gardados só neste dispositivo.',

  'settings.title': 'Axustes',
  'settings.care.title': 'Coidado de ti',
  'settings.care.text':
    'Mi Bitácora é un espazo persoal para soltar o día e mirar atrás con calma. Non é unha app para estar máis tempo no móbil nin substitúe a axuda dun profesional da saúde mental. Se estás pasando por un momento difícil, falar con alguén de confianza ou cun profesional pode axudarche.',
  'settings.appearance.title': 'Aparencia',
  'settings.appearance.themeAria': 'Tema',
  'theme.light': 'Claro',
  'theme.dark': 'Escuro',
  'theme.system': 'Sistema',
  'settings.language.title': 'Idioma',
  'settings.language.aria': 'Idioma da aplicación',
  'settings.language.hint':
    'Escolle o idioma da interface. As datas e a transcrición tamén se adaptan.',
  'settings.lock.title': 'Bloqueo de acceso',
  'settings.lock.hint':
    'Engade un PIN ou un contrasinal para que teñas que introducilo cada vez que abras a app.',
  'settings.lock.typeAria': 'Tipo de bloqueo',
  'settings.lock.optionPin': 'PIN',
  'settings.lock.optionPassword': 'Contrasinal',
  'settings.lock.pinField': 'PIN (4 a 8 díxitos)',
  'settings.lock.passwordField': 'Contrasinal (mínimo 6 caracteres)',
  'settings.lock.confirmField': 'Repite o {type}',
  'settings.lock.currentField': 'Introduce o teu {type} actual',
  'settings.lock.activate': 'Activar bloqueo',
  'settings.lock.save': 'Gardar bloqueo',
  'settings.lock.remove': 'Quitar bloqueo',
  'settings.lock.lockNow': 'Bloquear agora',
  'settings.lock.active': 'Bloqueo activado con {type}.',
  'settings.lock.saved': 'Bloqueo gardado.',
  'settings.lock.disabled': 'Bloqueo desactivado.',
  'settings.lock.errPinFormat': 'O PIN debe ter entre 4 e 8 díxitos.',
  'settings.lock.errPasswordShort': 'O contrasinal debe ter polo menos 6 caracteres.',
  'settings.lock.errMismatch': 'Os dous valores non coinciden.',
  'settings.lock.errWrong': 'O {type} actual non é correcto.',
  'settings.lock.errGeneric': 'Non se puido gardar o bloqueo. Inténtao de novo.',
  'settings.lock.important':
    'O bloqueo protexe o acceso desde a app, pero non cifra os datos gardados no dispositivo. Se esqueces o PIN ou o contrasinal, non hai forma de recuperalo desde a app; para máis protección, usa o contrasinal de Windows e BitLocker.',
  'lockType.pin': 'PIN',
  'lockType.password': 'contrasinal',
  'lockType.passwordCap': 'Contrasinal',
  'settings.ai.title': 'Transcrición con IA (opcional)',
  'settings.ai.hint':
    'O ditado en vivo usa o recoñecemento de voz do navegador cando está dispoñible. Se queres transcrición automática cando non o estea (por exemplo, na app de escritorio) ou de máis calidade, engade unha clave de OpenAI: os audios enviaranse directamente á API de Whisper.',
  'settings.ai.keyLabel': 'Clave API de OpenAI',
  'settings.ai.show': 'Ver',
  'settings.ai.hide': 'Ocultar',
  'settings.ai.save': 'Gardar',
  'settings.ai.saved':
    'Clave gardada en {place}. Usarase para transcribir os teus audios.',
  'settings.ai.removed': 'Clave eliminada. Xa non se usará transcrición con IA.',
  'settings.ai.keyHint':
    'A clave gárdase só en {place}. Tamén podes usar o ditado do navegador (se está dispoñible) e corrixir a transcrición a man.',
  'place.device': 'este equipo',
  'place.browser': 'este navegador',
  'settings.data.title': 'Os teus datos',
  'settings.data.hint.desktop':
    'Todo gárdase só neste equipo, dentro do almacenamento local da aplicación (IndexedDB): notas, audios e fotos. Exporta unha copia para non perdelo ou para levalo a outro dispositivo.',
  'settings.data.hint.browser':
    'Todo gárdase neste navegador (IndexedDB): notas, audios e fotos. Exporta unha copia para non perdelo ou para levalo a outro dispositivo.',
  'settings.data.export': 'Exportar copia',
  'settings.data.exporting': 'Exportando…',
  'settings.data.exported': 'Copia de seguridade descargada.',
  'settings.data.exportError': 'Non se puido exportar: {error}',
  'settings.data.import': 'Importar copia',
  'settings.data.importing': 'Importando…',
  'settings.data.replace': 'Substituír os meus datos',
  'settings.data.importConfirm':
    'Importar «{name}» substituirá todos os teus datos actuais polos do ficheiro.',
  'settings.data.imported':
    'Copia importada: {days} días, {entries} entradas e {photos} fotos.',
  'settings.data.importError': 'Non se puido importar: {error}',
  'settings.data.cleared.desktop':
    'Borráronse todos os datos deste equipo, incluída a clave de OpenAI.',
  'settings.data.cleared.browser':
    'Borráronse todos os datos deste navegador, incluída a clave de OpenAI.',
  'settings.data.clearError': 'Non se puido borrar: {error}',
  'settings.updates.title': 'Aplicación e actualizacións',
  'settings.updates.hint.desktop':
    'Versión {version}. As actualizacións descárganse desde a canle oficial e vérifícanse con sinatura dixital antes de instalarse. Só se comproba ao abrir a app (unha vez ao día) ou cando ti o pidas.',
  'settings.updates.hint.web':
    'Versión web {version}. Esta versión actualízase ao recargar a páxina; as actualizacións automáticas con aviso están dispoñibles na aplicación de escritorio.',
  'settings.updates.check': 'Comprobar actualizacións',
  'settings.updates.checking': 'Comprobando…',
  'settings.updates.upToDate': 'Estás ao día',
  'settings.updates.newVersion': 'Versión {version} dispoñible',
  'settings.updates.newBadge': 'Nova',
  'settings.updates.progressAria': 'Progreso da actualización',
  'settings.updates.dontClose': 'Non peches a aplicación.',
  'settings.updates.retryInstall': 'Reintentar instalación',
  'settings.updates.install': 'Instalar e reiniciar',
  'settings.updates.installHint':
    'Ao instalala, Mi Bitácora reiníciase. Os teus datos non se tocan.',
  'settings.danger.title': 'Zona perigosa',
  'settings.danger.confirm':
    '¿Borrar definitivamente todos os días, notas e audios? Non se pode desfacer.',
  'settings.danger.clear': 'Borrar todo',
  'settings.danger.clearing': 'Borrando…',
  'settings.danger.button': 'Borrar todos os meus datos',

  'updates.error.check':
    'Non se puido comprobar se hai actualizacións. Revisa a túa conexión e inténtao de novo.',
  'updates.error.install':
    'Non se puido descargar ou instalar a actualización. Comproba a túa conexión e inténtao de novo.',
  'updates.progress.installing': 'Instalando a actualización…',
  'updates.progress.restarting': 'Reiniciando Mi Bitácora…',
  'updates.progress.downloadingPct': 'Descargando actualización… {percent} %',
  'updates.progress.downloadingMb': 'Descargando actualización… {mb} MB',
  'updates.progress.downloading': 'Descargando actualización…',
  'updates.progress.dontClose': 'Non peches a aplicación.',
  'updates.manual.download': 'Descargar instalador',
  'updates.manual.downloadTitle': 'Abrir a descarga do instalador no navegador',
  'updates.manual.hint':
    'Se a instalación automática non funciona, descarga o instalador e execútao: instalarase sobre a versión anterior sen borrar os teus datos.',
  'updates.manual.page': 'Ver páxina da versión',
  'updates.manual.error': 'Non se puido abrir a ligazón de descarga.',
  'updates.banner.aria': 'Actualización dispoñible',
  'updates.banner.available': 'Nova versión dispoñible · v{version}',
  'updates.banner.updating': 'Actualizando Mi Bitácora',
  'updates.banner.defaultNotes':
    'Inclúe melloras e correccións. Instalarase nuns segundos.',
  'updates.banner.later': 'Máis tarde',
  'updates.banner.retry': 'Reintentar',
  'updates.banner.install': 'Instalar e reiniciar',

  'today.eyebrow': 'O teu recuncho de hoxe',
  'today.night.title': 'Boas noites',
  'today.night.text':
    'O día chega ao seu fin. Este é o teu momento para soltalo con calma, sen présa.',
  'today.morning.title': 'Bos días',
  'today.morning.text':
    'Comeza con calma. Aquí podes deixar o que sentes ou rescatar algo bo de onte.',
  'today.afternoon.title': 'Boas tardes',
  'today.afternoon.text':
    'Tómate un respiro. Este é o teu recuncho para poñer en palabras como vai o día.',

  'rating.1.label': 'Día moi difícil',
  'rating.1.short': 'Moi difícil',
  'rating.2.label': 'Día difícil',
  'rating.2.short': 'Difícil',
  'rating.3.label': 'Día normal',
  'rating.3.short': 'Normal',
  'rating.4.label': 'Bo día',
  'rating.4.short': 'Bo',
  'rating.5.label': 'Gran día',
  'rating.5.short': 'Xenial',
  'rating.picker.aria': 'Valoración do día',
  'rating.picker.removeTitle': 'Preme de novo para quitar a valoración',

  'day.today': 'Hoxe',
  'day.yesterday': 'Onte',
  'day.diary': 'Diario',
  'day.countsAria': 'Resumo de recordos do día',
  'day.rating.title': '¿Como foi o día?',
  'day.rating.summaryLabel': 'Resumo do día',
  'day.rating.summaryOptional': '(opcional, para recoñecelo no calendario)',
  'day.rating.summaryPlaceholder': 'Nunha frase: ¿como recordarías este día?',
  'day.thoughtsAria': 'Os teus pensamentos de hoxe',
  'day.thoughts.title': 'Cóntao á túa maneira',
  'day.thoughts.hint': 'Escribe ou grava o que queiras soltar. É só teu.',
  'day.saved.title': 'O que gardaches',
  'day.entries.one': '1 entrada',
  'day.entries.other': '{count} entradas',
  'day.delete.confirm':
    '¿Borrar todo o deste día? Eliminaranse a valoración, as notas, os audios e as fotos.',
  'day.delete.deleting': 'Borrando…',
  'day.delete.button': 'Borrar este día',
  'day.modalAria': 'Detalle do día',

  'composer.aria': 'Nova entrada',
  'composer.tabsAria': 'Tipo de entrada',
  'composer.write': 'Escribir',
  'composer.speak': 'Falar',
  'composer.saved': 'Gardado',
  'composer.placeholder': '¿Que pasou hoxe? ¿Como te sentiches? Escribe sen filtro…',
  'composer.ctrlEnter': 'Ctrl + Enter para gardar',
  'composer.saving': 'Gardando…',
  'composer.save': 'Gardar',
  'composer.saveError': 'Non se puido gardar a nota. Inténtao de novo.',
  'composer.audioReady': 'Audio listo · {duration}',
  'composer.transcriptLabel': 'Transcrición',
  'composer.transcriptEditable': '(podes editarla antes de gardar)',
  'composer.transcriptPlaceholder': 'Escribe aquí o que dixeches…',
  'composer.discard': 'Descartar',
  'composer.saveAudio': 'Gardar audio',
  'composer.saveAudioError': 'Non se puido gardar o audio. Inténtao de novo.',
  'composer.status.preparing': 'Preparando…',
  'composer.status.processing': 'Procesando…',
  'composer.status.recording': 'Gravando',
  'composer.status.microphone': 'Micrófono',
  'composer.status.moment': 'Un momento',
  'composer.livePlaceholder': 'Comeza a falar… a transcrición aparecerá aquí.',
  'composer.stopAndSave': 'Deter e gardar',
  'composer.startAria': 'Comezar a gravar',
  'composer.micTitle': 'Preme o micrófono e fala con calma',
  'composer.micHint.base':
    'Gardarase o audio e a súa transcrición en {language}.',
  'composer.micHint.liveWithKey':
    ' A transcrición farase con IA se o ditado en vivo non está dispoñible.',
  'composer.micHint.liveNoKey':
    ' Se o teu navegador non transcribe en vivo, poderás escribila a man.',
  'composer.micHint.desktop':
    ' Na app de escritorio non hai ditado en vivo: escribe a transcrición a man ou activa a transcrición con IA.',
  'composer.micHint.noSpeech':
    ' Este navegador non transcribe en vivo: poderás escribir a transcrición a man.',
  'composer.enableAI': 'Activar transcrición con IA en Axustes',
  'composer.thoughtPlaceholder': 'Escribe unha idea, unha reflexión, algo que che rolde…',
  'composer.thoughtSave': 'Gardar pensamento',
  'composer.thoughtMicTitle': 'Preme o micrófono e dilo con calma',
  'composer.thoughtTabsAria': 'Tipo de pensamento',

  'capture.aria': 'Deixar un pensamento',
  'capture.eyebrow': 'Un lugar para o que pensas',
  'capture.title': '¿Que tes na cabeza?',
  'capture.hint':
    'Déixao aquí, aínda que sexa unha frase solta. Non fai falta que sexa sobre hoxe nin que teña sentido.',

  'thoughts.eyebrow': 'O que fuches deixando',
  'thoughts.title': 'Pensamentos',
  'thoughts.searchPlaceholder': 'Buscar nos teus pensamentos…',
  'thoughts.searchAria': 'Buscar nos pensamentos',
  'thoughts.filterAria': 'Filtrar pensamentos',
  'thoughts.filterAll': 'Todos',
  'thoughts.filterText': 'Notas',
  'thoughts.filterAudio': 'Audios',
  'thoughts.countOne': '1 pensamento gardado',
  'thoughts.countOther': '{count} pensamentos gardados',
  'thoughts.groupCountOne': '1 pensamento',
  'thoughts.groupCountOther': '{count} pensamentos',
  'thoughts.emptyTitle': 'Aquí irán aparecendo os teus pensamentos',
  'thoughts.emptyText':
    'Deixa o primeiro arriba, cando queiras. Pode ser unha idea, unha dúbida, unha reflexión ou simplemente o que teñas na cabeza.',
  'thoughts.noResults': 'Non hai pensamentos que coincidan coa túa busca.',
  'thoughts.clearFilters': 'Limpar filtros',

  'good.aria': 'Algo bo do día',
  'good.title': 'Algo bo do día',
  'good.other': 'Outra idea',
  'good.otherTitle': 'Ver outra pregunta',
  'good.placeholder':
    'Aínda que o día fose difícil, ¿hai algo pequeno que mereza quedar?',
  'good.hint': 'Non ten que ser nada grande. Un café, unha charla, un raio de sol…',

  'photos.aria': 'Fotos do día',
  'photos.title': 'Fotos do día',
  'photos.hint': 'As imaxes que mellor representan este día.',
  'photos.add': 'Engadir fotos',
  'photos.saving': 'Gardando…',
  'photos.empty': 'Arrastra aquí as túas fotos ou preme «Engadir fotos».',
  'photos.viewAria': 'Ver foto: {name}',
  'photos.unavailable': 'Non dispoñible',
  'photos.removeAria': 'Quitar foto',
  'photos.removeConfirm': '¿Quitar esta foto?',
  'photos.removeNo': 'Non',
  'photos.removeYes': 'Quitar',
  'photos.confirmAria': 'Confirmar quitar foto',
  'photos.skippedOne': 'Ignorouse 1 ficheiro porque non era unha imaxe válida.',
  'photos.skippedMany':
    'Ignoráronse {count} ficheiros porque non eran imaxes válidas.',
  'photos.addError': 'Non se puideron gardar as fotos. Inténtao de novo.',
  'photos.removeError': 'Non se puido quitar a foto. Inténtao de novo.',
  'photos.saveOneError':
    'Non se puido gardar unha foto. Pode que non quede espazo suficiente no dispositivo.',
  'photos.saveManyError':
    'Non se puideron gardar todas as fotos. Pode que non quede espazo suficiente no dispositivo.',

  'entry.audio': 'Audio',
  'entry.note': 'Nota',
  'entry.editTranscript': 'Editar transcrición',
  'entry.editNote': 'Editar nota',
  'entry.deleteAria': 'Eliminar entrada',
  'entry.transcriptPlaceholder': 'Escribe a transcrición…',
  'entry.notePlaceholder': 'Escribe a túa nota…',
  'entry.save': 'Gardar',
  'entry.noTranscript': 'Sen transcrición. Preme o lapis para engadila.',
  'entry.emptyNote': 'Nota baleira.',
  'entry.deleteConfirm': '¿Eliminar esta entrada?',
  'entry.delete': 'Eliminar',

  'audio.unavailable': 'Audio non dispoñible',
  'audio.play': 'Reproducir audio',
  'audio.pause': 'Pausar audio',
  'audio.position': 'Posición do audio',

  'lightbox.aria': 'Foto do día',
  'lightbox.prev': 'Foto anterior',
  'lightbox.next': 'Foto seguinte',
  'lightbox.loadError': 'Non se puido cargar a foto.',
  'lightbox.loading': 'Cargando foto…',

  'diary.eyebrow': 'Os teus días',
  'diary.title': 'Diario',
  'diary.savedOne': '1 día gardado',
  'diary.savedOther': '{count} días gardados',
  'diary.searchPlaceholder': 'Buscar en notas, audios, fotos ou momentos bos…',
  'diary.searchAria': 'Buscar no diario',
  'diary.filterAria': 'Filtrar por valoración',
  'diary.all': 'Todos',
  'diary.unrated': 'Sen valorar',
  'diary.emptyTitle': 'Aquí irán aparecendo os teus días',
  'diary.emptyText':
    'Non hai présa. Cando queiras, escribe ou grava como foi o teu día, garda unha foto ou rescata algo bo da xornada.',
  'diary.emptyCta': 'Escribir sobre hoxe',
  'diary.noResults': 'Non hai días que coincidan coa túa busca.',
  'diary.clearFilters': 'Limpar filtros',
  'diary.emptySummaryPhotos': 'Un día gardado en fotos.',
  'diary.emptySummaryEntries': 'Sen resumo. Abre o día para ver o que gardaches.',
  'diary.emptySummaryRating': 'Só a valoración do día.',
  'diary.goodPrefix': 'Algo bo: {text}',
  'diary.noNotesPhotos': 'Sen notas nin fotos',

  'calendar.eyebrow': 'Dunha ollada',
  'calendar.title': 'Calendario',
  'calendar.tapHint': 'Preme un día para abrilo',
  'calendar.prevMonth': 'Mes anterior',
  'calendar.nextMonth': 'Mes seguinte',
  'calendar.monthAria': 'Resumo do mes',
  'calendar.avg': 'Media do mes',
  'calendar.ratedOne': 'día valorado',
  'calendar.ratedOther': 'días valorados',
  'calendar.entriesOne': 'entrada',
  'calendar.entriesOther': 'entradas',
  'calendar.audiosOne': 'audio',
  'calendar.audiosOther': 'audios',
  'calendar.today': 'Hoxe',
  'calendar.legendAria': 'Lenda de cores',
  'calendar.legendNote': 'Os puntos indican notas, audios e fotos.',
  'calendar.unrated': 'Sen valorar',
  'calendar.photoOne': 'foto',
  'calendar.photoOther': 'fotos',
  'calendar.goodPrefix': 'Algo bo: {text}',

  'stats.eyebrow': 'Con calma',
  'stats.title': 'Estatísticas',
  'stats.subtitle': 'Unha ollada amable aos teus días',
  'stats.emptyTitle': 'Aínda non hai nada que mirar, e está ben',
  'stats.emptyText':
    'Cando comeces a gardar os teus días, aquí verás con calma como te fuches sentindo. Non hai présa nin metas que cumprir.',
  'stats.emptyCta': 'Escribir sobre hoxe',
  'stats.range.30': '30 días',
  'stats.range.90': '90 días',
  'stats.range.year': 'Ano',
  'stats.avg.eyebrow': 'Media dos teus días',
  'stats.avg.captionWith': '{emoji} De media, os teus días son «{label}».',
  'stats.avg.captionNone': 'Aínda non valoraches ningún día.',
  'stats.avg.hintNone': 'Valora os teus días coas caras para ver a túa media. Sen présa.',
  'stats.avg.hintOne':
    'Calculada sobre 1 día valorado. Non é unha competición: é só unha brúxula.',
  'stats.avg.hintOther':
    'Calculada sobre {count} días valorados. Non é unha competición: é só unha brúxula.',
  'stats.tile.days': 'Días na túa bitácora',
  'stats.tile.good': 'Cousas boas rescatadas',
  'stats.tile.entries': '{notes} notas · {audios} audios',
  'stats.tile.photos': 'Fotos gardadas',
  'stats.tile.audioTime': 'Tempo falado con calma',
  'stats.trend.title': 'Como fuches sentindo os días',
  'stats.trend.periodAria': 'Período',
  'stats.trend.aria': 'Evolución da valoración do día',
  'stats.trend.empty': 'Non hai días valorados neste período.',
  'stats.trend.avgLabel': 'media {avg}',
  'stats.dist.title': 'Distribución de días',
  'stats.dist.rated': '{count} valorados',
  'stats.dist.ratedOne': '1 valorado',
  'stats.dist.none': 'Aínda non valoraches ningún día.',
  'stats.weekday.title': 'Por día da semana',
  'stats.weekday.best': 'Mellor: {day} ({avg})',
  'stats.weekday.none':
    'Valora algúns días e, se queres, descubre que días adoitan sentarte mellor.',
  'stats.weekday.aria': 'Media de valoración por día da semana',
  'stats.weekday.tooltipValue': '{day}: {avg} de media ({count} días)',
  'stats.weekday.tooltipNone': '{day}: sen datos',

  'recorder.transcribing': 'Transcribindo con IA…',
  'recorder.warningWhisper':
    'Non se puido transcribir automaticamente: {error}. Podes escribir a transcrición a man.',
  'recorder.warningNoSpeech':
    'Non se puido transcribir automaticamente. Podes escribir a transcrición a man ao gardar.',
  'recorder.error.notAllowed':
    'O navegador non permite a transcrición automática. O audio gardarase igualmente.',
  'recorder.error.unavailable':
    'A transcrición en vivo non está dispoñible agora. O audio gardarase igualmente.',
  'recorder.error.unsupported':
    'Non se pode gravar audio aquí. Proba con Chrome, Edge ou Safari actualizado.',
  'recorder.error.denied':
    'Permiso de micrófono denegado. Actívao nos axustes do sistema (ou do navegador) para poder gravar.',
  'recorder.error.notFound': 'Non se atopou ningún micrófono dispoñible.',
  'recorder.error.access':
    'Non se puido acceder ao micrófono. Comproba que está conectado e dispoñible.',
  'recorder.error.browser': 'O teu navegador non permite gravar audio.',
  'recorder.error.record': 'Houbo un problema durante a gravación.',
  'recorder.error.start': 'Non se puido iniciar a gravación.',

  'backup.readError': 'Non se puido ler o ficheiro',
  'backup.invalidJson': 'O ficheiro non é un JSON válido.',
  'backup.invalidBackup': 'O ficheiro non é unha copia de seguridade de Mi Bitácora.',
  'backup.invalidMedia': 'A copia contén un ficheiro multimedia non válido.',
  'backup.tooLarge': 'A copia é demasiado grande para importala neste dispositivo.',
  'date.weekday.0': 'luns',
  'date.weekday.1': 'martes',
  'date.weekday.2': 'mércores',
  'date.weekday.3': 'xoves',
  'date.weekday.4': 'venres',
  'date.weekday.5': 'sábado',
  'date.weekday.6': 'domingo',
};

const DICTIONARIES: Record<Language, Record<TranslationKey, string>> = {
  es,
  gl,
};

function readStoredLanguage(): Language {
  try {
    const value = localStorage.getItem(LANGUAGE_STORAGE);
    if (value === 'es' || value === 'gl') return value;
  } catch {
    // storage unavailable
  }
  return 'es';
}

let currentLanguage: Language = typeof window !== 'undefined' ? readStoredLanguage() : 'es';
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

export function getLanguage(): Language {
  return currentLanguage;
}

export function setLanguage(language: Language): void {
  if (language === currentLanguage) return;
  currentLanguage = language;
  try {
    localStorage.setItem(LANGUAGE_STORAGE, language);
  } catch {
    // ignore storage errors
  }
  if (typeof document !== 'undefined') document.documentElement.lang = language;
  notify();
}

export function applyStoredLanguage(): void {
  currentLanguage = readStoredLanguage();
  if (typeof document !== 'undefined') document.documentElement.lang = currentLanguage;
}

export function locale(): string {
  return currentLanguage === 'gl' ? 'gl-ES' : 'es-ES';
}

export function languageName(language: Language = currentLanguage): string {
  return language === 'gl' ? 'galego' : 'español';
}

export function speechLocale(language: Language = currentLanguage): string {
  return language === 'gl' ? 'gl-ES' : 'es-ES';
}

export function whisperLanguage(language: Language = currentLanguage): string {
  return language === 'gl' ? 'gl' : 'es';
}

export function translate(
  language: Language,
  key: TranslationKey,
  params?: Record<string, string | number>,
): string {
  let text = DICTIONARIES[language][key] ?? es[key] ?? key;
  if (params) {
    for (const [name, value] of Object.entries(params)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
  }
  return text;
}

export function tr(key: TranslationKey, params?: Record<string, string | number>): string {
  return translate(currentLanguage, key, params);
}

export function formatNumber(value: number, options?: Intl.NumberFormatOptions): string {
  return value.toLocaleString(locale(), options);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): Language {
  return currentLanguage;
}

export function useI18n(): {
  lang: Language;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
} {
  const lang = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>) =>
      translate(lang, key, params),
    [lang],
  );
  return { lang, t };
}
