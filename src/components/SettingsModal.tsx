import { useRef, useState } from 'react';
import { useJournal } from '../context/JournalContext';
import { useModalBehavior } from '../hooks/useModalBehavior';
import type { UpdaterController } from '../hooks/useUpdater';
import { downloadBackup, importBackupFile } from '../lib/backup';
import { clearAll } from '../lib/db';
import { getApiKey, setApiKey, type ThemePreference } from '../lib/settings';
import { Icon } from './Icons';

interface SettingsModalProps {
  onClose: () => void;
  themePref: ThemePreference;
  onThemeChange: (pref: ThemePreference) => void;
  updater: UpdaterController;
}

interface Message {
  kind: 'success' | 'error';
  text: string;
}

const THEMES: { value: ThemePreference; label: string }[] = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
  { value: 'system', label: 'Sistema' },
];

function updateProgressText(updater: UpdaterController): string {
  const { phase, progress } = updater;
  const downloaded = progress?.downloaded ?? 0;
  const total = progress?.total ?? null;
  if (phase === 'installing') return 'Instalando la actualización…';
  if (phase === 'restarting') return 'Reiniciando Mi Bitácora…';
  if (total && total > 0) {
    return `Descargando actualización… ${Math.min(100, Math.round((downloaded / total) * 100))} %`;
  }
  return downloaded > 0
    ? `Descargando actualización… ${(downloaded / (1024 * 1024)).toLocaleString('es-ES', {
        maximumFractionDigits: 1,
        minimumFractionDigits: 1,
      })} MB`
    : 'Descargando actualización…';
}

export function SettingsModal({
  onClose,
  themePref,
  onThemeChange,
  updater,
}: SettingsModalProps) {
  useModalBehavior(onClose);
  const { refresh } = useJournal();
  const desktop = updater.desktop;
  const updateBusy =
    updater.phase === 'downloading' ||
    updater.phase === 'installing' ||
    updater.phase === 'restarting';
  const updatePercent =
    updater.progress?.total && updater.progress.total > 0
      ? Math.min(100, Math.round((updater.progress.downloaded / updater.progress.total) * 100))
      : null;
  const [apiKeyDraft, setApiKeyDraft] = useState(() => getApiKey());
  const [showKey, setShowKey] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const [pendingImport, setPendingImport] = useState<File | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [busy, setBusy] = useState<'export' | 'import' | 'clear' | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const saveKey = () => {
    setApiKey(apiKeyDraft);
    setMessage({
      kind: 'success',
      text: apiKeyDraft.trim()
        ? `Clave guardada en ${desktop ? 'este equipo' : 'este navegador'}. Se usará para transcribir tus audios.`
        : 'Clave eliminada. Ya no se usará transcripción con IA.',
    });
  };

  const handleExport = async () => {
    setBusy('export');
    setMessage(null);
    try {
      await downloadBackup();
      setMessage({ kind: 'success', text: 'Copia de seguridad descargada.' });
    } catch (err) {
      setMessage({ kind: 'error', text: `No se pudo exportar: ${(err as Error).message}` });
    } finally {
      setBusy(null);
    }
  };

  const handleImport = async () => {
    if (!pendingImport) return;
    setBusy('import');
    setMessage(null);
    try {
      const result = await importBackupFile(pendingImport);
      await refresh();
      setPendingImport(null);
      setMessage({
        kind: 'success',
        text: `Copia importada: ${result.days} días, ${result.entries} entradas y ${result.photos} fotos.`,
      });
    } catch (err) {
      setMessage({ kind: 'error', text: `No se pudo importar: ${(err as Error).message}` });
    } finally {
      setBusy(null);
    }
  };

  const handleClear = async () => {
    setBusy('clear');
    setMessage(null);
    try {
      await clearAll();
      await refresh();
      setConfirmClear(false);
      setMessage({
        kind: 'success',
        text: desktop
          ? 'Se han borrado todos los datos de este equipo.'
          : 'Se han borrado todos los datos de este navegador.',
      });
    } catch (err) {
      setMessage({ kind: 'error', text: `No se pudo borrar: ${(err as Error).message}` });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div
      className="modal-backdrop elevated"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel settings-modal" role="dialog" aria-modal="true" aria-label="Ajustes">
        <header className="settings-head">
          <h2>Ajustes</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar">
            <Icon name="x" size={20} />
          </button>
        </header>

        {message && (
          <p className={`notice ${message.kind === 'success' ? 'success' : 'error'}`} role="status">
            {message.text}
          </p>
        )}

        <section className="settings-section">
          <h3>Cuidado de ti</h3>
          <p className="hint">
            Mi Bitácora es un espacio personal para soltar el día y mirar atrás con calma. No es una
            app para estar más tiempo en el móvil ni sustituye la ayuda de un profesional de la
            salud mental. Si estás pasando por un momento difícil, hablar con alguien de confianza
            o con un profesional puede ayudarte.
          </p>
        </section>

        <section className="settings-section">
          <h3>Apariencia</h3>
          <div className="segmented" role="group" aria-label="Tema">
            {THEMES.map((t) => (
              <button
                key={t.value}
                type="button"
                className={`segmented-btn${themePref === t.value ? ' active' : ''}`}
                aria-pressed={themePref === t.value}
                onClick={() => onThemeChange(t.value)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </section>

        <section className="settings-section">
          <h3>Transcripción con IA (opcional)</h3>
          <p className="hint">
            El dictado en vivo usa el reconocimiento de voz del navegador cuando está disponible.
            Si quieres transcripción automática cuando no lo esté (por ejemplo, en la app de
            escritorio) o de más calidad, añade una clave de OpenAI: los audios se enviarán
            directamente a la API de Whisper.
          </p>
          <label className="field-label" htmlFor="openai-key">
            Clave API de OpenAI
          </label>
          <div className="inline-field">
            <input
              id="openai-key"
              className="input"
              type={showKey ? 'text' : 'password'}
              value={apiKeyDraft}
              placeholder="sk-…"
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => setApiKeyDraft(e.target.value)}
            />
            <button
              type="button"
              className="btn ghost small"
              onClick={() => setShowKey((v) => !v)}
            >
              {showKey ? 'Ocultar' : 'Ver'}
            </button>
            <button type="button" className="btn primary small" onClick={saveKey}>
              Guardar
            </button>
          </div>
          <p className="hint">
            La clave se guarda solo en {desktop ? 'este equipo' : 'este navegador'}. También puedes
            usar el dictado del navegador (si está disponible) y corregir la transcripción a mano.
          </p>
        </section>

        <section className="settings-section">
          <h3>Tus datos</h3>
          <p className="hint">
            {desktop
              ? 'Todo se guarda solo en este equipo, dentro del almacenamiento local de la aplicación (IndexedDB): notas, audios y fotos. Exporta una copia para no perderlo o para pasarlo a otro dispositivo.'
              : 'Todo se guarda en este navegador (IndexedDB): notas, audios y fotos. Exporta una copia para no perderlo o para pasarlo a otro dispositivo.'}
          </p>
          <div className="settings-actions">
            <button
              type="button"
              className="btn ghost"
              onClick={() => void handleExport()}
              disabled={busy !== null}
            >
              <Icon name="download" size={16} />
              {busy === 'export' ? 'Exportando…' : 'Exportar copia'}
            </button>
            <button
              type="button"
              className="btn ghost"
              onClick={() => fileInputRef.current?.click()}
              disabled={busy !== null}
            >
              <Icon name="upload" size={16} />
              Importar copia
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                e.target.value = '';
                if (file) {
                  setConfirmClear(false);
                  setPendingImport(file);
                }
              }}
            />
          </div>
          {pendingImport && (
            <div className="confirm-bar standalone">
              <span>
                Importar «{pendingImport.name}» sustituirá todos tus datos actuales por los del
                archivo.
              </span>
              <div className="confirm-actions">
                <button
                  type="button"
                  className="btn ghost small"
                  onClick={() => setPendingImport(null)}
                  disabled={busy !== null}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="btn primary small"
                  onClick={() => void handleImport()}
                  disabled={busy !== null}
                >
                  {busy === 'import' ? 'Importando…' : 'Sustituir mis datos'}
                </button>
              </div>
            </div>
          )}
        </section>

        <section className="settings-section">
          <h3>Aplicación y actualizaciones</h3>
          {updater.desktop ? (
            <>
              <p className="hint">
                Versión {updater.currentVersion}. Las actualizaciones se descargan desde el canal
                oficial y se verifican con firma digital antes de instalarse. Solo se comprueba al
                abrir la app (una vez al día) o cuando tú lo pidas.
              </p>
              <div className="updater-row">
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => void updater.check()}
                  disabled={updater.busy}
                >
                  <Icon name="refresh" size={15} />
                  {updater.phase === 'checking' ? 'Comprobando…' : 'Comprobar actualizaciones'}
                </button>
                {updater.phase === 'up-to-date' && !updater.error && (
                  <span className="updater-status success">
                    <Icon name="check" size={14} /> Estás al día
                  </span>
                )}
              </div>
              {updater.error?.context === 'check' && (
                <p className="notice error" role="alert">
                  {updater.error.message}
                </p>
              )}
              {updater.updateInfo && (
                <div className="update-card">
                  <div className="update-card-head">
                    <strong>Versión {updater.updateInfo.version} disponible</strong>
                    {!updateBusy && !updater.dismissed && (
                      <span className="badge accent">Nueva</span>
                    )}
                  </div>
                  {updater.updateInfo.notes && (
                    <p className="update-notes">{updater.updateInfo.notes}</p>
                  )}
                  {updater.error?.context === 'install' && (
                    <p className="notice error" role="alert">
                      {updater.error.message}
                    </p>
                  )}
                  {updateBusy ? (
                    <div className="update-card-progress">
                      <span>{updateProgressText(updater)}</span>
                      <div
                        className={`update-progress${updatePercent == null ? ' indeterminate' : ''}`}
                        role="progressbar"
                        aria-label="Progreso de la actualización"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={updatePercent ?? undefined}
                      >
                        <span
                          className="update-progress-fill"
                          style={{ width: `${updatePercent ?? 100}%` }}
                        />
                      </div>
                      <span className="hint">No cierres la aplicación.</span>
                    </div>
                  ) : (
                    <div className="updater-row">
                      <button
                        type="button"
                        className="btn primary"
                        onClick={() => void updater.install()}
                        disabled={updater.busy}
                      >
                        <Icon
                          name={updater.error?.context === 'install' ? 'refresh' : 'download'}
                          size={15}
                        />
                        {updater.error?.context === 'install'
                          ? 'Reintentar instalación'
                          : 'Instalar y reiniciar'}
                      </button>
                      <span className="hint">
                        Al instalarla, Mi Bitácora se reinicia. Tus datos no se tocan.
                      </span>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <p className="hint">
              Versión web {updater.currentVersion}. Las actualizaciones automáticas con aviso están
              disponibles en la aplicación de escritorio.
            </p>
          )}
        </section>

        <section className="settings-section danger-zone">
          <h3>Zona peligrosa</h3>
          {confirmClear ? (
            <div className="confirm-bar standalone">
              <span>¿Borrar definitivamente todos los días, notas y audios? No se puede deshacer.</span>
              <div className="confirm-actions">
                <button
                  type="button"
                  className="btn ghost small"
                  onClick={() => setConfirmClear(false)}
                  disabled={busy !== null}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="btn danger small"
                  onClick={() => void handleClear()}
                  disabled={busy !== null}
                >
                  <Icon name="trash" size={14} />
                  {busy === 'clear' ? 'Borrando…' : 'Borrar todo'}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              className="btn danger-outline"
              onClick={() => {
                setPendingImport(null);
                setConfirmClear(true);
              }}
            >
              <Icon name="trash" size={16} />
              Borrar todos mis datos
            </button>
          )}
        </section>
      </div>
    </div>
  );
}
