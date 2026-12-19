import { useEffect } from 'react';
import { useModalBehavior } from '../hooks/useModalBehavior';
import { usePhotoUrl } from '../hooks/usePhotoUrl';
import { formatShortDate } from '../lib/dates';
import type { PhotoRecord } from '../types';
import { Icon } from './Icons';

interface PhotoLightboxProps {
  photo: PhotoRecord;
  total: number;
  onPrev?: () => void;
  onNext?: () => void;
  onClose: () => void;
}

export function PhotoLightbox({ photo, total, onPrev, onNext, onClose }: PhotoLightboxProps) {
  useModalBehavior(onClose);
  const { url, failed } = usePhotoUrl(photo.id);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft' && onPrev) onPrev();
      if (event.key === 'ArrowRight' && onNext) onNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onPrev, onNext]);

  return (
    <div
      className="modal-backdrop lightbox-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="lightbox" role="dialog" aria-modal="true" aria-label="Foto del día">
        <button type="button" className="icon-btn lightbox-close" onClick={onClose} aria-label="Cerrar">
          <Icon name="x" size={22} />
        </button>
        {onPrev && (
          <button
            type="button"
            className="icon-btn lightbox-nav prev"
            onClick={onPrev}
            aria-label="Foto anterior"
          >
            <Icon name="chevronLeft" size={26} />
          </button>
        )}
        <div className="lightbox-stage">
          {failed ? (
            <span className="lightbox-loading">No se pudo cargar la foto.</span>
          ) : url ? (
            <img className="lightbox-img" src={url} alt={photo.name} />
          ) : (
            <span className="lightbox-loading">
              <span className="spinner" aria-hidden="true" /> Cargando foto…
            </span>
          )}
        </div>
        {onNext && (
          <button
            type="button"
            className="icon-btn lightbox-nav next"
            onClick={onNext}
            aria-label="Foto siguiente"
          >
            <Icon name="chevronRight" size={26} />
          </button>
        )}
        <p className="lightbox-caption">
          {formatShortDate(photo.date)}
          {total > 1 ? ` · ${photo.name}` : ''}
        </p>
      </div>
    </div>
  );
}
