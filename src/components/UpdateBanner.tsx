import type { UpdaterController } from '../hooks/useUpdater';
import { formatNumber, useI18n, type TranslationKey } from '../lib/i18n';
import { manualInstallerUrl, openExternalUrl } from '../lib/updates';
import { Icon } from './Icons';

function progressLabel(
  t: (key: TranslationKey, params?: Record<string, string | number>) => string,
  phase: UpdaterController['phase'],
  downloaded: number,
  total: number | null,
): string {
  if (phase === 'installing') return t('updates.progress.installing');
  if (phase === 'restarting') return t('updates.progress.restarting');
  if (total && total > 0) {
    const pct = Math.min(100, Math.round((downloaded / total) * 100));
    return t('updates.progress.downloadingPct', { percent: pct });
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

interface UpdateBannerProps {
  updater: UpdaterController;
}

export function UpdateBanner({ updater }: UpdateBannerProps) {
  const { t } = useI18n();
  const { updateInfo, phase, progress, error, dismissed } = updater;
  if (!updateInfo || dismissed) return null;

  const busy =
    phase === 'downloading' || phase === 'installing' || phase === 'restarting';
  const installFailed = error?.context === 'install';
  const downloaded = progress?.downloaded ?? 0;
  const total = progress?.total ?? null;
  const pct = total && total > 0 ? Math.min(100, Math.round((downloaded / total) * 100)) : null;
  const notes = updateInfo.notes.split('\n').find((line) => line.trim().length > 0)?.trim();

  return (
    <div className="update-banner-wrap">
      <section
        className={`update-banner card${busy ? ' is-busy' : ''}${installFailed ? ' has-error' : ''}`}
        aria-label={t('updates.banner.aria')}
        aria-live="polite"
      >
        <span className="update-banner-icon" aria-hidden="true">
          <Icon name={installFailed ? 'info' : 'sparkles'} size={19} />
        </span>
        <div className="update-banner-body">
          <strong className="update-banner-title">
            {busy && phase !== 'downloading'
              ? t('updates.banner.updating')
              : t('updates.banner.available', { version: updateInfo.version })}
          </strong>
          {busy ? (
            <>
              <p className="update-banner-text">
                {progressLabel(t, phase, downloaded, total)} {t('updates.progress.dontClose')}
              </p>
              <div
                className={`update-progress${pct == null ? ' indeterminate' : ''}`}
                role="progressbar"
                aria-label={t('settings.updates.progressAria')}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={pct ?? undefined}
              >
                <span className="update-progress-fill" style={{ width: `${pct ?? 100}%` }} />
              </div>
            </>
          ) : installFailed ? (
            <p className="update-banner-text error-text">
              {error?.message ?? t('updates.error.install')}
            </p>
          ) : (
            <p className="update-banner-text">{notes || t('updates.banner.defaultNotes')}</p>
          )}
        </div>
        {!busy && (
          <div className="update-banner-actions">
            <button
              type="button"
              className="btn ghost small"
              onClick={updater.dismiss}
              disabled={updater.busy}
            >
              {t('updates.banner.later')}
            </button>
            <button
              type="button"
              className="btn ghost small"
              onClick={() => void openExternalUrl(manualInstallerUrl(updateInfo.version))}
              disabled={updater.busy}
              title={t('updates.manual.downloadTitle')}
            >
              <Icon name="download" size={15} />
              {t('updates.manual.download')}
            </button>
            <button
              type="button"
              className="btn primary small"
              onClick={() => void updater.install()}
              disabled={updater.busy}
            >
              <Icon name={installFailed ? 'refresh' : 'download'} size={15} />
              {installFailed ? t('updates.banner.retry') : t('updates.banner.install')}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
