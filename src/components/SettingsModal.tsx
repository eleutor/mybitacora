import { useRef, useState } from 'react';
import { useJournal } from '../context/JournalContext';
import { useModalBehavior } from '../hooks/useModalBehavior';
import type { UpdaterController } from '../hooks/useUpdater';
import { downloadBackup, importBackupFile } from '../lib/backup';
import { clearAll } from '../lib/db';
import {
  formatNumber,
  LANGUAGES,
  setLanguage,
  useI18n,
  type TranslationKey,
} from '../lib/i18n';
import {
  clearLock,
  getLockConfig,
  lockTypeLabelKey,
  setLock,
  validateLockSecret,
  verifyLock,
  type LockConfig,
  type LockType,
} from '../lib/lock';
import { getApiKey, setApiKey, type ThemePreference } from '../lib/settings';
import { manualInstallerUrl, openExternalUrl, releasePageUrl } from '../lib/updates';
import { Icon } from './Icons';

interface SettingsModalProps {
  onClose: () => void;
  themePref: ThemePreference;
  onThemeChange: (pref: ThemePreference) => void;
  updater: UpdaterController;
  onLockNow?: () => void;
  onLockStateChange: (enabled: boolean) => void;
}

interface Message {
  kind: 'success' | 'error';
  text: string;
}

const THEMES: { value: ThemePreference; labelKey: TranslationKey }[] = [
  { value: 'light', labelKey: 'theme.light' },
  { value: 'dark', labelKey: 'theme.dark' },
  { value: 'system', labelKey: 'theme.system' },
];

const LOCK_TYPES: LockType[] = ['pin', 'password'];

type Translate = (key: TranslationKey, params?: Record<string, string | number>) => string;

function updateProgressText(t: Translate, updater: UpdaterController): string {
  const { phase, progress } = updater;
  const downloaded = progress?.downloaded ?? 0;
  const total = progress?.total ?? null;
  if (phase === 'installing') return t('updates.progress.installing');
  if (phase === 'restarting') return t('updates.progress.restarting');
  if (total && total > 0) {
    return t('updates.progress.downloadingPct', {
      percent: Math.min(100, Math.round((downloaded / total) * 100)),
    });
  }
  return downloaded > 0
    ? t('updates.progress.downloadingMb', {
        mb: formatNumber(downloaded / (1024 * 1024), {
          maximumFractionDigits: 1,
          minimumFractionDigits: 1,
        }),
      })
    : t('updates.progress.downloading');
}

export function SettingsModal({
  onClose,
  themePref,
  onThemeChange,
  updater,
  onLockNow,
  onLockStateChange,
}: SettingsModalProps) {
  const { t, lang } = useI18n();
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

  const [lockConfig, setLockConfig] = useState<LockConfig | null>(() => getLockConfig());
  const [lockType, setLockType] = useState<LockType>(() => getLockConfig()?.type ?? 'pin');
  const [currentSecret, setCurrentSecret] = useState('');
  const [newSecret, setNewSecret] = useState('');
  const [confirmSecret, setConfirmSecret] = useState('');
  const [lockMessage, setLockMessage] = useState<Message | null>(null);
  const [lockBusy, setLockBusy] = useState(false);

  const pair = desktop ? t('place.device') : t('place.browser');
  const typeName = (type: LockType, capitalized = false) => t(lockTypeLabelKey(type, capitalized));
  const lockInputProps = (type: LockType) => ({
    type: 'password' as const,
    inputMode: (type === 'pin' ? 'numeric' : 'text') as 'numeric' | 'text',
    autoComplete: 'off' as const,
    maxLength: type === 'pin' ? 8 : 128,
    spellCheck: false,
  });
  const cleanSecret = (type: LockType, value: string) =>
    type === 'pin' ? value.replace(/\D/g, '') : value;

  const openUpdateLink = async (url: string) => {
    const ok = await openExternalUrl(url);
    if (!ok) {
      setMessage({ kind: 'error', text: t('updates.manual.error') });
    }
  };

  const saveKey = () => {
    setApiKey(apiKeyDraft);
    setMessage({
      kind: 'success',
      text: apiKeyDraft.trim()
        ? t('settings.ai.saved', { place: pair })
        : t('settings.ai.removed'),
    });
  };

  const handleExport = async () => {
    setBusy('export');
    setMessage(null);
    try {
      await downloadBackup();
      setMessage({ kind: 'success', text: t('settings.data.exported') });
    } catch (err) {
      setMessage({
        kind: 'error',
        text: t('settings.data.exportError', { error: (err as Error).message }),
      });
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
        text: t('settings.data.imported', {
          days: result.days,
          entries: result.entries,
          photos: result.photos,
        }),
      });
    } catch (err) {
      setMessage({
        kind: 'error',
        text: t('settings.data.importError', { error: (err as Error).message }),
      });
    } finally {
      setBusy(null);
    }
  };

  const handleClear = async () => {
    setBusy('clear');
    setMessage(null);
    try {
      await clearAll();
      setApiKey('');
      setApiKeyDraft('');
      await refresh();
      setConfirmClear(false);
      setMessage({
        kind: 'success',
        text: t(desktop ? 'settings.data.cleared.desktop' : 'settings.data.cleared.browser'),
      });
    } catch (err) {
      setMessage({
        kind: 'error',
        text: t('settings.data.clearError', { error: (err as Error).message }),
      });
    } finally {
      setBusy(null);
    }
  };

  const changeLockType = (next: LockType) => {
    setLockType(next);
    setNewSecret('');
    setConfirmSecret('');
    setLockMessage(null);
  };

  const handleSaveLock = async () => {
    if (lockBusy) return;
    setLockMessage(null);
    const validation = validateLockSecret(lockType, newSecret);
    if (validation) {
      setLockMessage({
        kind: 'error',
        text: t(
          validation === 'pin'
            ? 'settings.lock.errPinFormat'
            : 'settings.lock.errPasswordShort',
        ),
      });
      return;
    }
    if (newSecret !== confirmSecret) {
      setLockMessage({ kind: 'error', text: t('settings.lock.errMismatch') });
      return;
    }
    setLockBusy(true);
    try {
      if (lockConfig) {
        const currentOk = await verifyLock(currentSecret);
        if (!currentOk) {
          setLockMessage({
            kind: 'error',
            text: t('settings.lock.errWrong', { type: typeName(lockConfig.type) }),
          });
          return;
        }
      }
      await setLock(lockType, newSecret);
      setLockConfig(getLockConfig());
      onLockStateChange(true);
      setCurrentSecret('');
      setNewSecret('');
      setConfirmSecret('');
      setLockMessage({ kind: 'success', text: t('settings.lock.saved') });
    } catch {
      setLockMessage({ kind: 'error', text: t('settings.lock.errGeneric') });
    } finally {
      setLockBusy(false);
    }
  };

  const handleRemoveLock = async () => {
    if (lockBusy || !lockConfig) return;
    setLockMessage(null);
    setLockBusy(true);
    try {
      const currentOk = await verifyLock(currentSecret);
      if (!currentOk) {
        setLockMessage({
          kind: 'error',
          text: t('settings.lock.errWrong', { type: typeName(lockConfig.type) }),
        });
        return;
      }
      clearLock();
      setLockConfig(null);
      onLockStateChange(false);
      setCurrentSecret('');
      setNewSecret('');
      setConfirmSecret('');
      setLockMessage({ kind: 'success', text: t('settings.lock.disabled') });
    } catch {
      setLockMessage({ kind: 'error', text: t('settings.lock.errGeneric') });
    } finally {
      setLockBusy(false);
    }
  };

  return (
    <div
      className="modal-backdrop elevated"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-panel settings-modal"
        role="dialog"
        aria-modal="true"
        aria-label={t('settings.title')}
      >
        <header className="settings-head">
          <h2>{t('settings.title')}</h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label={t('common.close')}
          >
            <Icon name="x" size={20} />
          </button>
        </header>

        {message && (
          <p className={`notice ${message.kind === 'success' ? 'success' : 'error'}`} role="status">
            {message.text}
          </p>
        )}

        <section className="settings-section">
          <h3>{t('settings.care.title')}</h3>
          <p className="hint">{t('settings.care.text')}</p>
        </section>

        <section className="settings-section">
          <h3>{t('settings.appearance.title')}</h3>
          <div className="segmented" role="group" aria-label={t('settings.appearance.themeAria')}>
            {THEMES.map((item) => (
              <button
                key={item.value}
                type="button"
                className={`segmented-btn${themePref === item.value ? ' active' : ''}`}
                aria-pressed={themePref === item.value}
                onClick={() => onThemeChange(item.value)}
              >
                {t(item.labelKey)}
              </button>
            ))}
          </div>
        </section>

        <section className="settings-section">
          <h3>{t('settings.language.title')}</h3>
          <div className="segmented" role="group" aria-label={t('settings.language.aria')}>
            {LANGUAGES.map((item) => (
              <button
                key={item.value}
                type="button"
                className={`segmented-btn${lang === item.value ? ' active' : ''}`}
                aria-pressed={lang === item.value}
                onClick={() => setLanguage(item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="hint">{t('settings.language.hint')}</p>
        </section>

        <section className="settings-section">
          <h3>{t('settings.lock.title')}</h3>
          <p className="hint">{t('settings.lock.hint')}</p>
          {lockConfig && (
            <div className="lock-status-row">
              <span className="lock-status">
                <Icon name="lock" size={14} />
                {t('settings.lock.active', { type: typeName(lockConfig.type) })}
              </span>
              {onLockNow && (
                <button type="button" className="btn ghost small" onClick={onLockNow}>
                  <Icon name="lock" size={14} />
                  {t('settings.lock.lockNow')}
                </button>
              )}
            </div>
          )}
          <div className="segmented" role="group" aria-label={t('settings.lock.typeAria')}>
            {LOCK_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                className={`segmented-btn${lockType === type ? ' active' : ''}`}
                aria-pressed={lockType === type}
                onClick={() => changeLockType(type)}
                disabled={lockBusy}
              >
                {t(type === 'pin' ? 'settings.lock.optionPin' : 'settings.lock.optionPassword')}
              </button>
            ))}
          </div>
          {lockConfig && (
            <>
              <label className="field-label" htmlFor="lock-current">
                {t('settings.lock.currentField', { type: typeName(lockConfig.type) })}
              </label>
              <input
                id="lock-current"
                className="input"
                {...lockInputProps(lockConfig.type)}
                value={currentSecret}
                onChange={(e) =>
                  setCurrentSecret(cleanSecret(lockConfig.type, e.target.value))
                }
              />
            </>
          )}
          <label className="field-label" htmlFor="lock-new">
            {t(lockType === 'pin' ? 'settings.lock.pinField' : 'settings.lock.passwordField')}
          </label>
          <input
            id="lock-new"
            className="input"
            {...lockInputProps(lockType)}
            value={newSecret}
            onChange={(e) => setNewSecret(cleanSecret(lockType, e.target.value))}
          />
          <label className="field-label" htmlFor="lock-confirm">
            {t('settings.lock.confirmField', { type: typeName(lockType) })}
          </label>
          <input
            id="lock-confirm"
            className="input"
            {...lockInputProps(lockType)}
            value={confirmSecret}
            onChange={(e) => setConfirmSecret(cleanSecret(lockType, e.target.value))}
          />
          <div className="settings-actions">
            <button
              type="button"
              className="btn primary"
              onClick={() => void handleSaveLock()}
              disabled={lockBusy || !newSecret || !confirmSecret}
            >
              <Icon name="lock" size={15} />
              {lockConfig ? t('settings.lock.save') : t('settings.lock.activate')}
            </button>
            {lockConfig && (
              <button
                type="button"
                className="btn ghost"
                onClick={() => void handleRemoveLock()}
                disabled={lockBusy || !currentSecret}
              >
                {t('settings.lock.remove')}
              </button>
            )}
          </div>
          {lockMessage && (
            <p
              className={`notice ${lockMessage.kind === 'success' ? 'success' : 'error'}`}
              role="status"
            >
              {lockMessage.text}
            </p>
          )}
          <p className="hint">{t('settings.lock.important')}</p>
        </section>

        <section className="settings-section">
          <h3>{t('settings.ai.title')}</h3>
          <p className="hint">{t('settings.ai.hint')}</p>
          <label className="field-label" htmlFor="openai-key">
            {t('settings.ai.keyLabel')}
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
              {showKey ? t('settings.ai.hide') : t('settings.ai.show')}
            </button>
            <button type="button" className="btn primary small" onClick={saveKey}>
              {t('settings.ai.save')}
            </button>
          </div>
          <p className="hint">{t('settings.ai.keyHint', { place: pair })}</p>
        </section>

        <section className="settings-section">
          <h3>{t('settings.data.title')}</h3>
          <p className="hint">
            {t(desktop ? 'settings.data.hint.desktop' : 'settings.data.hint.browser')}
          </p>
          <div className="settings-actions">
            <button
              type="button"
              className="btn ghost"
              onClick={() => void handleExport()}
              disabled={busy !== null}
            >
              <Icon name="download" size={16} />
              {busy === 'export' ? t('settings.data.exporting') : t('settings.data.export')}
            </button>
            <button
              type="button"
              className="btn ghost"
              onClick={() => fileInputRef.current?.click()}
              disabled={busy !== null}
            >
              <Icon name="upload" size={16} />
              {t('settings.data.import')}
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
              <span>{t('settings.data.importConfirm', { name: pendingImport.name })}</span>
              <div className="confirm-actions">
                <button
                  type="button"
                  className="btn ghost small"
                  onClick={() => setPendingImport(null)}
                  disabled={busy !== null}
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="button"
                  className="btn primary small"
                  onClick={() => void handleImport()}
                  disabled={busy !== null}
                >
                  {busy === 'import' ? t('settings.data.importing') : t('settings.data.replace')}
                </button>
              </div>
            </div>
          )}
        </section>

        <section className="settings-section">
          <h3>{t('settings.updates.title')}</h3>
          {updater.desktop ? (
            <>
              <p className="hint">
                {t('settings.updates.hint.desktop', { version: updater.currentVersion })}
              </p>
              <div className="updater-row">
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => void updater.check()}
                  disabled={updater.busy}
                >
                  <Icon name="refresh" size={15} />
                  {updater.phase === 'checking'
                    ? t('settings.updates.checking')
                    : t('settings.updates.check')}
                </button>
                {updater.phase === 'up-to-date' && !updater.error && (
                  <span className="updater-status success">
                    <Icon name="check" size={14} /> {t('settings.updates.upToDate')}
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
                    <strong>
                      {t('settings.updates.newVersion', { version: updater.updateInfo.version })}
                    </strong>
                    {!updateBusy && !updater.dismissed && (
                      <span className="badge accent">{t('settings.updates.newBadge')}</span>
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
                      <span>{updateProgressText(t, updater)}</span>
                      <div
                        className={`update-progress${updatePercent == null ? ' indeterminate' : ''}`}
                        role="progressbar"
                        aria-label={t('settings.updates.progressAria')}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={updatePercent ?? undefined}
                      >
                        <span
                          className="update-progress-fill"
                          style={{ width: `${updatePercent ?? 100}%` }}
                        />
                      </div>
                      <span className="hint">{t('settings.updates.dontClose')}</span>
                    </div>
                  ) : (
                    <>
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
                            ? t('settings.updates.retryInstall')
                            : t('settings.updates.install')}
                        </button>
                        <button
                          type="button"
                          className="btn ghost"
                          onClick={() =>
                            void openUpdateLink(manualInstallerUrl(updater.updateInfo!.version))
                          }
                          disabled={updater.busy}
                          title={t('updates.manual.downloadTitle')}
                        >
                          <Icon name="download" size={15} />
                          {t('updates.manual.download')}
                        </button>
                        <span className="hint">{t('settings.updates.installHint')}</span>
                      </div>
                      <p className="hint update-manual-hint">
                        {t('updates.manual.hint')}{' '}
                        <button
                          type="button"
                          className="link-btn"
                          onClick={() =>
                            void openUpdateLink(releasePageUrl(updater.updateInfo!.version))
                          }
                        >
                          {t('updates.manual.page')}
                        </button>
                      </p>
                    </>
                  )}
                </div>
              )}
            </>
          ) : (
            <p className="hint">
              {t('settings.updates.hint.web', { version: updater.currentVersion })}
            </p>
          )}
        </section>

        <section className="settings-section danger-zone">
          <h3>{t('settings.danger.title')}</h3>
          {confirmClear ? (
            <div className="confirm-bar standalone">
              <span>{t('settings.danger.confirm')}</span>
              <div className="confirm-actions">
                <button
                  type="button"
                  className="btn ghost small"
                  onClick={() => setConfirmClear(false)}
                  disabled={busy !== null}
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="button"
                  className="btn danger small"
                  onClick={() => void handleClear()}
                  disabled={busy !== null}
                >
                  <Icon name="trash" size={14} />
                  {busy === 'clear' ? t('settings.danger.clearing') : t('settings.danger.clear')}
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
              {t('settings.danger.button')}
            </button>
          )}
        </section>
      </div>
    </div>
  );
}
