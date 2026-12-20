import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useI18n } from '../lib/i18n';
import { getLockConfig, verifyLock } from '../lib/lock';
import { Icon } from './Icons';

interface LockScreenProps {
  onUnlocked: () => void;
}

export function LockScreen({ onUnlocked }: LockScreenProps) {
  const { t } = useI18n();
  const [config] = useState(() => getLockConfig());
  const [secret, setSecret] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const type = config?.type ?? 'password';

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!config) onUnlocked();
  }, [config, onUnlocked]);

  if (!config) return null;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!secret || busy) return;
    setBusy(true);
    setError(null);
    try {
      const ok = await verifyLock(secret);
      if (ok) {
        onUnlocked();
        return;
      }
      setSecret('');
      setError(t(type === 'pin' ? 'lock.errorPin' : 'lock.errorPassword'));
      const attempts = failedAttempts + 1;
      setFailedAttempts(attempts);
      inputRef.current?.focus();
      // Slow down casual guessing from the lock screen (the hash itself is still
      // only a client-side gate and does not encrypt the diary data).
      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, Math.min(3000, attempts * 400));
      });
    } catch {
      setError(t('lock.errorGeneric'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="lock-screen">
      <form className="lock-card" onSubmit={(event) => void submit(event)}>
        <div className="lock-brand">
          <img src={`${import.meta.env.BASE_URL}icon.svg`} width={44} height={44} alt="" />
          <span className="lock-brand-name">Mi Bitácora</span>
        </div>
        <div className="lock-icon" aria-hidden="true">
          <Icon name="lock" size={22} />
        </div>
        <p className="eyebrow">{t('lock.eyebrow')}</p>
        <h1>{t('lock.title')}</h1>
        <p className="lock-subtitle">
          {t(type === 'pin' ? 'lock.subtitlePin' : 'lock.subtitlePassword')}
        </p>
        <label className="field-label" htmlFor="lock-secret">
          {t(type === 'pin' ? 'lock.labelPin' : 'lock.labelPassword')}
        </label>
        <input
          ref={inputRef}
          id="lock-secret"
          className="input lock-input"
          type="password"
          inputMode={type === 'pin' ? 'numeric' : 'text'}
          autoComplete="off"
          autoFocus
          maxLength={type === 'pin' ? 8 : 128}
          value={secret}
          aria-invalid={!!error}
          aria-describedby={error ? 'lock-error' : undefined}
          onChange={(event) => {
            const next =
              type === 'pin'
                ? event.target.value.replace(/\D/g, '')
                : event.target.value;
            setSecret(next);
            if (error) setError(null);
          }}
        />
        {error && (
          <p id="lock-error" className="notice error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn primary lock-submit" disabled={!secret || busy}>
          <Icon name="lock" size={16} />
          {busy ? t('lock.unlocking') : t('lock.submit')}
        </button>
        <p className="hint lock-hint">{t('lock.hint')}</p>
      </form>
    </div>
  );
}
