import { useEffect, useRef, useState } from 'react';
import { isTauri } from '@tauri-apps/api/core';
import { useJournal } from '../context/JournalContext';
import { formatDuration } from '../lib/dates';
import { useRecorder, type RecordingResult } from '../hooks/useRecorder';
import { getApiKey } from '../lib/settings';
import { languageName, useI18n } from '../lib/i18n';
import { Icon } from './Icons';

interface ComposerProps {
  date: string;
  onOpenSettings?: () => void;
  /** 'thought' uses warmer copy for the free-form thought capture. */
  variant?: 'day' | 'thought';
}

type Tab = 'write' | 'speak';

export function Composer({ date, onOpenSettings, variant = 'day' }: ComposerProps) {
  const { t, lang } = useI18n();
  const isThought = variant === 'thought';
  const { addTextEntry, addAudioEntry } = useJournal();
  const recorder = useRecorder();
  const desktop = isTauri();
  const [tab, setTab] = useState<Tab>('write');
  const [text, setText] = useState('');
  const [savingText, setSavingText] = useState(false);
  const [flash, setFlash] = useState(false);
  const [review, setReview] = useState<RecordingResult | null>(null);
  const [reviewUrl, setReviewUrl] = useState<string | null>(null);
  const [transcriptDraft, setTranscriptDraft] = useState('');
  const [savingAudio, setSavingAudio] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const reviewUrlRef = useRef<string | null>(null);
  const flashTimer = useRef<number | null>(null);

  const hasApiKey = !!getApiKey();
  const busy = recorder.status !== 'idle';

  const revokeReviewUrl = () => {
    if (reviewUrlRef.current) {
      URL.revokeObjectURL(reviewUrlRef.current);
      reviewUrlRef.current = null;
    }
    setReviewUrl(null);
  };

  useEffect(() => {
    return () => {
      if (reviewUrlRef.current) URL.revokeObjectURL(reviewUrlRef.current);
      if (flashTimer.current != null) window.clearTimeout(flashTimer.current);
    };
  }, []);

  const saveText = async () => {
    const value = text.trim();
    if (!value || savingText) return;
    setSavingText(true);
    setLocalError(null);
    try {
      await addTextEntry(date, value);
      setText('');
      setFlash(true);
      if (flashTimer.current != null) window.clearTimeout(flashTimer.current);
      flashTimer.current = window.setTimeout(() => setFlash(false), 1800);
    } catch {
      setLocalError(t('composer.saveError'));
    } finally {
      setSavingText(false);
    }
  };

  const startRecording = async () => {
    setLocalError(null);
    setFlash(false);
    if (review) {
      revokeReviewUrl();
      setReview(null);
      setTranscriptDraft('');
    }
    await recorder.start();
  };

  const stopRecording = async () => {
    const result = await recorder.stop();
    if (!result) return;
    revokeReviewUrl();
    const url = URL.createObjectURL(result.blob);
    reviewUrlRef.current = url;
    setReviewUrl(url);
    setReview(result);
    setTranscriptDraft(result.transcript);
  };

  const discardReview = () => {
    revokeReviewUrl();
    setReview(null);
    setTranscriptDraft('');
  };

  const saveAudio = async () => {
    if (!review || savingAudio) return;
    setSavingAudio(true);
    setLocalError(null);
    try {
      await addAudioEntry({
        date,
        text: transcriptDraft,
        blob: review.blob,
        mime: review.mime,
        duration: review.duration,
      });
      discardReview();
      setFlash(true);
      if (flashTimer.current != null) window.clearTimeout(flashTimer.current);
      flashTimer.current = window.setTimeout(() => setFlash(false), 1800);
    } catch {
      setLocalError(t('composer.saveAudioError'));
    } finally {
      setSavingAudio(false);
    }
  };

  const error = localError ?? recorder.error;
  const micHint =
    t('composer.micHint.base', { language: languageName(lang) }) +
    (recorder.speechSupported
      ? hasApiKey
        ? t('composer.micHint.liveWithKey')
        : t('composer.micHint.liveNoKey')
      : desktop
        ? t('composer.micHint.desktop')
        : t('composer.micHint.noSpeech'));

  return (
    <section
      className={`composer card${isThought ? ' thought-composer' : ''}`}
      aria-label={isThought ? t('capture.aria') : t('composer.aria')}
    >
      <div
        className="composer-tabs"
        role="tablist"
        aria-label={isThought ? t('composer.thoughtTabsAria') : t('composer.tabsAria')}
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'write'}
          className={`composer-tab${tab === 'write' ? ' active' : ''}`}
          onClick={() => setTab('write')}
          disabled={busy}
        >
          <Icon name="pencil" size={17} />
          {t('composer.write')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'speak'}
          className={`composer-tab${tab === 'speak' ? ' active' : ''}`}
          onClick={() => setTab('speak')}
          disabled={busy}
        >
          <Icon name="mic" size={17} />
          {t('composer.speak')}
        </button>
        {flash && (
          <span className="composer-flash" role="status">
            <Icon name="check" size={15} /> {t('composer.saved')}
          </span>
        )}
      </div>

      {tab === 'write' ? (
        <div className="composer-panel" role="tabpanel">
          <textarea
            className="textarea composer-textarea"
            placeholder={isThought ? t('composer.thoughtPlaceholder') : t('composer.placeholder')}
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                void saveText();
              }
            }}
          />
          <div className="composer-actions">
            <span className="hint">{t('composer.ctrlEnter')}</span>
            <button
              type="button"
              className="btn primary"
              onClick={() => void saveText()}
              disabled={!text.trim() || savingText}
            >
              <Icon name="plus" size={17} />
              {savingText
                ? t('composer.saving')
                : isThought
                  ? t('composer.thoughtSave')
                  : t('composer.save')}
            </button>
          </div>
        </div>
      ) : (
        <div className="composer-panel" role="tabpanel">
          {review ? (
            <div className="review-card">
              <div className="review-head">
                <span className="badge success">
                  <Icon name="check" size={14} />{' '}
                  {t('composer.audioReady', { duration: formatDuration(review.duration) })}
                </span>
              </div>
              {reviewUrl && (
                <audio className="review-audio" controls src={reviewUrl} preload="metadata" />
              )}
              {review.warning && <p className="notice warn">{review.warning}</p>}
              <label className="field-label" htmlFor="transcript-review">
                {t('composer.transcriptLabel')}{' '}
                <span className="muted">{t('composer.transcriptEditable')}</span>
              </label>
              <textarea
                id="transcript-review"
                className="textarea"
                rows={4}
                value={transcriptDraft}
                placeholder={t('composer.transcriptPlaceholder')}
                onChange={(e) => setTranscriptDraft(e.target.value)}
              />
              <div className="composer-actions">
                <button
                  type="button"
                  className="btn ghost"
                  onClick={discardReview}
                  disabled={savingAudio}
                >
                  {t('composer.discard')}
                </button>
                <button
                  type="button"
                  className="btn primary"
                  onClick={() => void saveAudio()}
                  disabled={savingAudio}
                >
                  <Icon name="check" size={17} />
                  {savingAudio ? t('composer.saving') : t('composer.saveAudio')}
                </button>
              </div>
            </div>
          ) : busy ? (
            <div className="recorder-live">
              <div className="recorder-indicator">
                <span className="rec-pulse" aria-hidden="true" />
                <span className="rec-timer" aria-live="off">
                  {recorder.status === 'recording'
                    ? formatDuration(recorder.elapsed)
                    : recorder.status === 'starting'
                      ? t('composer.status.preparing')
                      : t('composer.status.processing')}
                </span>
                <span className="rec-status">
                  {recorder.status === 'recording'
                    ? t('composer.status.recording')
                    : recorder.status === 'starting'
                      ? t('composer.status.microphone')
                      : t('composer.status.moment')}
                </span>
              </div>
              {recorder.liveNotice && <p className="notice info">{recorder.liveNotice}</p>}
              {recorder.status === 'recording' && (
                <div className="live-transcript" aria-live="polite">
                  {recorder.transcript ? (
                    <p>{recorder.transcript}</p>
                  ) : (
                    <p className="muted">{t('composer.livePlaceholder')}</p>
                  )}
                </div>
              )}
              {recorder.status === 'recording' && (
                <div className="composer-actions">
                  <button type="button" className="btn ghost" onClick={recorder.cancel}>
                    {t('common.cancel')}
                  </button>
                  <button
                    type="button"
                    className="btn primary"
                    onClick={() => void stopRecording()}
                  >
                    <Icon name="stop" size={16} />
                    {t('composer.stopAndSave')}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="recorder-idle">
              <button
                type="button"
                className="mic-button"
                onClick={() => void startRecording()}
                aria-label={t('composer.startAria')}
              >
                <Icon name="mic" size={30} />
              </button>
              <div className="recorder-copy">
                <strong>
                  {isThought ? t('composer.thoughtMicTitle') : t('composer.micTitle')}
                </strong>
                <p className="hint">{micHint}</p>
                {!hasApiKey && onOpenSettings && (
                  <button type="button" className="link-btn" onClick={onOpenSettings}>
                    <Icon name="sparkles" size={14} />
                    {t('composer.enableAI')}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
