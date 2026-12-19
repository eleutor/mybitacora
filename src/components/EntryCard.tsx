import { useEffect, useRef, useState } from 'react';
import type { EntryRecord } from '../types';
import { formatDuration, formatRelativeTime } from '../lib/dates';
import { useI18n } from '../lib/i18n';
import { AudioPlayer } from './AudioPlayer';
import { Icon } from './Icons';

interface EntryCardProps {
  entry: EntryRecord;
  onSaveText: (id: string, text: string) => void | Promise<void>;
  onDelete: (id: string) => void | Promise<void>;
}

export function EntryCard({ entry, onSaveText, onDelete }: EntryCardProps) {
  const { t } = useI18n();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(entry.text);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!editing) setDraft(entry.text);
  }, [entry.text, editing]);

  useEffect(() => {
    if (editing) {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }
    }
  }, [editing]);

  const startEdit = () => {
    setDraft(entry.text);
    setConfirming(false);
    setEditing(true);
  };

  const save = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onSaveText(entry.id, draft);
      setEditing(false);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onDelete(entry.id);
    } finally {
      setBusy(false);
    }
  };

  const isAudio = entry.type === 'audio';
  const time = formatRelativeTime(entry.createdAt);

  return (
    <article className={`entry-card${isAudio ? ' is-audio' : ''}`}>
      <header className="entry-head">
        <div className="entry-meta">
          <span className="entry-type">
            <Icon name={isAudio ? 'mic' : 'pencil'} size={14} />
            {isAudio ? t('entry.audio') : t('entry.note')}
          </span>
          <span className="entry-dot">·</span>
          <span className="entry-time">{time}</span>
          {isAudio && entry.duration ? (
            <>
              <span className="entry-dot">·</span>
              <span className="entry-time">{formatDuration(entry.duration)}</span>
            </>
          ) : null}
        </div>
        {!editing && (
          <div className="entry-actions">
            <button
              type="button"
              className="icon-btn small"
              onClick={startEdit}
              aria-label={isAudio ? t('entry.editTranscript') : t('entry.editNote')}
              title={isAudio ? t('entry.editTranscript') : t('entry.editNote')}
            >
              <Icon name="pencil" size={15} />
            </button>
            <button
              type="button"
              className="icon-btn small danger"
              onClick={() => setConfirming(true)}
              aria-label={t('entry.deleteAria')}
              title={t('entry.deleteAria')}
            >
              <Icon name="trash" size={15} />
            </button>
          </div>
        )}
      </header>

      {isAudio && entry.audioId && <AudioPlayer audioId={entry.audioId} duration={entry.duration} />}

      {editing ? (
        <div className="entry-edit">
          <textarea
            ref={textareaRef}
            className="textarea"
            value={draft}
            rows={3}
            placeholder={
              isAudio ? t('entry.transcriptPlaceholder') : t('entry.notePlaceholder')
            }
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                void save();
              }
              if (e.key === 'Escape') {
                e.preventDefault();
                setEditing(false);
              }
            }}
          />
          <div className="entry-edit-actions">
            <button type="button" className="btn ghost small" onClick={() => setEditing(false)}>
              {t('common.cancel')}
            </button>
            <button
              type="button"
              className="btn primary small"
              onClick={() => void save()}
              disabled={busy}
            >
              <Icon name="check" size={15} />
              {t('entry.save')}
            </button>
          </div>
        </div>
      ) : entry.text ? (
        <p className={`entry-text${isAudio ? ' transcript' : ''}`}>{entry.text}</p>
      ) : (
        <p className="entry-empty">
          {isAudio ? t('entry.noTranscript') : t('entry.emptyNote')}
        </p>
      )}

      {confirming && (
        <div className="confirm-bar">
          <span>{t('entry.deleteConfirm')}</span>
          <div className="confirm-actions">
            <button
              type="button"
              className="btn ghost small"
              onClick={() => setConfirming(false)}
              disabled={busy}
            >
              {t('common.cancel')}
            </button>
            <button
              type="button"
              className="btn danger small"
              onClick={() => void remove()}
              disabled={busy}
            >
              <Icon name="trash" size={14} />
              {t('entry.delete')}
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
