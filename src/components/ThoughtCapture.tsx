import { todayKey } from '../lib/dates';
import { useI18n } from '../lib/i18n';
import { Composer } from './Composer';

interface ThoughtCaptureProps {
  onOpenSettings?: () => void;
}

/**
 * Free-form capture used on Hoy and Pensamientos. It saves with today's date (the
 * entry timestamp keeps the exact time), but it does not require a rating, a
 * summary or the rest of the daily ritual.
 */
export function ThoughtCapture({ onOpenSettings }: ThoughtCaptureProps) {
  const { t } = useI18n();
  const today = todayKey();

  return (
    <section className="thought-capture" aria-label={t('capture.aria')}>
      <div className="thought-capture-head">
        <p className="eyebrow">{t('capture.eyebrow')}</p>
        <h2>{t('capture.title')}</h2>
        <p className="hint">{t('capture.hint')}</p>
      </div>
      <Composer date={today} onOpenSettings={onOpenSettings} variant="thought" />
    </section>
  );
}
