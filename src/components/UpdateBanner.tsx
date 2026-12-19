import type { UpdaterController } from '../hooks/useUpdater';
import { Icon } from './Icons';

function formatMegabytes(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  return `${mb.toLocaleString('es-ES', { maximumFractionDigits: 1, minimumFractionDigits: 1 })} MB`;
}

function progressLabel(
  phase: UpdaterController['phase'],
  downloaded: number,
  total: number | null,
): string {
  if (phase === 'installing') return 'Instalando la actualización…';
  if (phase === 'restarting') return 'Reiniciando Mi Bitácora…';
  if (total && total > 0) {
    const pct = Math.min(100, Math.round((downloaded / total) * 100));
    return `Descargando actualización… ${pct} %`;
  }
  return downloaded > 0
    ? `Descargando actualización… ${formatMegabytes(downloaded)}`
    : 'Descargando actualización…';
}

interface UpdateBannerProps {
  updater: UpdaterController;
}

export function UpdateBanner({ updater }: UpdateBannerProps) {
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
        aria-label="Actualización disponible"
        aria-live="polite"
      >
        <span className="update-banner-icon" aria-hidden="true">
          <Icon name={installFailed ? 'info' : 'sparkles'} size={19} />
        </span>
        <div className="update-banner-body">
          <strong className="update-banner-title">
            {busy && phase !== 'downloading'
              ? 'Actualizando Mi Bitácora'
              : `Nueva versión disponible · v${updateInfo.version}`}
          </strong>
          {busy ? (
            <>
              <p className="update-banner-text">
                {progressLabel(phase, downloaded, total)} No cierres la aplicación.
              </p>
              <div
                className={`update-progress${pct == null ? ' indeterminate' : ''}`}
                role="progressbar"
                aria-label="Progreso de la actualización"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={pct ?? undefined}
              >
                <span className="update-progress-fill" style={{ width: `${pct ?? 100}%` }} />
              </div>
            </>
          ) : installFailed ? (
            <p className="update-banner-text error-text">
              {error?.message ?? 'No se pudo instalar la actualización.'}
            </p>
          ) : (
            <p className="update-banner-text">
              {notes || 'Incluye mejoras y correcciones. Se instalará en unos segundos.'}
            </p>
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
              Más tarde
            </button>
            <button
              type="button"
              className="btn primary small"
              onClick={() => void updater.install()}
              disabled={updater.busy}
            >
              <Icon name={installFailed ? 'refresh' : 'download'} size={15} />
              {installFailed ? 'Reintentar' : 'Instalar y reiniciar'}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
