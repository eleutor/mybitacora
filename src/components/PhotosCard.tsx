import { useRef, useState, type DragEvent } from 'react';
import { useJournal } from '../context/JournalContext';
import { usePhotoUrl } from '../hooks/usePhotoUrl';
import { useI18n } from '../lib/i18n';
import type { PhotoRecord } from '../types';
import { Icon } from './Icons';
import { PhotoLightbox } from './PhotoLightbox';

interface PhotoThumbProps {
  photo: PhotoRecord;
  confirming: boolean;
  removing: boolean;
  onOpen: () => void;
  onAskRemove: () => void;
  onCancelRemove: () => void;
  onRemove: () => void;
}

function PhotoThumb({
  photo,
  confirming,
  removing,
  onOpen,
  onAskRemove,
  onCancelRemove,
  onRemove,
}: PhotoThumbProps) {
  const { t } = useI18n();
  const { url, failed } = usePhotoUrl(photo.id);

  return (
    <div className="photo-thumb">
      <button
        type="button"
        className="photo-open"
        onClick={onOpen}
        disabled={!url}
        aria-label={t('photos.viewAria', { name: photo.name })}
      >
        {url ? (
          <img src={url} alt={photo.name} loading="lazy" />
        ) : (
          <span className="photo-placeholder">
            {failed ? t('photos.unavailable') : <span className="spinner" aria-hidden="true" />}
          </span>
        )}
      </button>
      {!confirming && (
        <button
          type="button"
          className="photo-remove"
          onClick={onAskRemove}
          aria-label={t('photos.removeAria')}
          title={t('photos.removeAria')}
        >
          <Icon name="x" size={14} />
        </button>
      )}
      {confirming && (
        <div className="photo-confirm" role="group" aria-label={t('photos.confirmAria')}>
          <span>{t('photos.removeConfirm')}</span>
          <div className="photo-confirm-actions">
            <button type="button" className="btn small ghost" onClick={onCancelRemove} disabled={removing}>
              {t('photos.removeNo')}
            </button>
            <button type="button" className="btn small danger" onClick={onRemove} disabled={removing}>
              {removing ? '…' : t('photos.removeYes')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

interface PhotosCardProps {
  date: string;
}

export function PhotosCard({ date }: PhotosCardProps) {
  const { t } = useI18n();
  const { photosByDate, addPhotos, removePhoto } = useJournal();
  const photos = photosByDate[date] ?? [];
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [lightboxId, setLightboxId] = useState<string | null>(null);

  const handleFiles = async (list: FileList | File[]) => {
    const files = Array.from(list);
    if (files.length === 0 || busy) return;
    setError(null);
    setBusy(true);
    try {
      const result = await addPhotos(date, files);
      if (result.error) {
        setError(result.error);
      } else if (result.skipped > 0) {
        setError(
          result.skipped === 1
            ? t('photos.skippedOne')
            : t('photos.skippedMany', { count: result.skipped }),
        );
      }
    } catch {
      setError(t('photos.addError'));
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async (photo: PhotoRecord) => {
    if (removingId) return;
    setRemovingId(photo.id);
    try {
      await removePhoto(photo.id);
      setConfirmId(null);
      if (lightboxId === photo.id) setLightboxId(null);
    } catch {
      setError(t('photos.removeError'));
    } finally {
      setRemovingId(null);
    }
  };

  const onDragOver = (e: DragEvent<HTMLElement>) => {
    if (e.dataTransfer.types.includes('Files')) {
      e.preventDefault();
      setDragging(true);
    }
  };
  const onDragLeave = (e: DragEvent<HTMLElement>) => {
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    setDragging(false);
  };
  const onDrop = (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void handleFiles(e.dataTransfer.files);
    }
  };

  const lightboxIndex = lightboxId ? photos.findIndex((p) => p.id === lightboxId) : -1;
  const lightboxPhoto = lightboxIndex >= 0 ? photos[lightboxIndex] : null;

  return (
    <section
      className={`card photos-card${dragging ? ' dragging' : ''}`}
      aria-label={t('photos.aria')}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <div className="section-head">
        <div className="photos-title">
          <span className="good-icon photo-icon" aria-hidden="true">
            <Icon name="image" size={18} />
          </span>
          <div>
            <h3>{t('photos.title')}</h3>
            <p className="hint">{t('photos.hint')}</p>
          </div>
        </div>
        <button
          type="button"
          className="btn ghost small"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
        >
          <Icon name="plus" size={15} />
          {busy ? t('photos.saving') : t('photos.add')}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            const files = e.target.files ? Array.from(e.target.files) : [];
            e.target.value = '';
            void handleFiles(files);
          }}
        />
      </div>

      {photos.length > 0 ? (
        <div className="photo-grid">
          {photos.map((photo) => (
            <PhotoThumb
              key={photo.id}
              photo={photo}
              confirming={confirmId === photo.id}
              removing={removingId === photo.id}
              onOpen={() => setLightboxId(photo.id)}
              onAskRemove={() => setConfirmId(photo.id)}
              onCancelRemove={() => setConfirmId(null)}
              onRemove={() => void handleRemove(photo)}
            />
          ))}
        </div>
      ) : (
        <div className="photo-empty">
          <Icon name="image" size={22} />
          <span>{t('photos.empty')}</span>
        </div>
      )}

      {error && (
        <p className="notice warn" role="status">
          {error}
        </p>
      )}

      {lightboxPhoto && (
        <PhotoLightbox
          photo={lightboxPhoto}
          total={photos.length}
          onPrev={
            photos.length > 1
              ? () => setLightboxId(photos[(lightboxIndex - 1 + photos.length) % photos.length].id)
              : undefined
          }
          onNext={
            photos.length > 1
              ? () => setLightboxId(photos[(lightboxIndex + 1) % photos.length].id)
              : undefined
          }
          onClose={() => setLightboxId(null)}
        />
      )}
    </section>
  );
}
