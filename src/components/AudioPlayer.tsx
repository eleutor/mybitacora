import { useEffect, useRef, useState } from 'react';
import { getAudio } from '../lib/db';
import { formatDuration } from '../lib/dates';
import { useI18n } from '../lib/i18n';
import { Icon } from './Icons';

interface AudioPlayerProps {
  audioId: string;
  duration?: number;
}

export function AudioPlayer({ audioId, duration }: AudioPlayerProps) {
  const { t } = useI18n();
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [total, setTotal] = useState(duration ?? 0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;
    setUrl(null);
    setFailed(false);
    (async () => {
      try {
        const record = await getAudio(audioId);
        if (!record) {
          if (!cancelled) setFailed(true);
          return;
        }
        objectUrl = URL.createObjectURL(record.blob);
        if (cancelled) {
          URL.revokeObjectURL(objectUrl);
          return;
        }
        setUrl(objectUrl);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [audioId]);

  const toggle = async () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      try {
        await el.play();
      } catch {
        setFailed(true);
      }
    } else {
      el.pause();
    }
  };

  const seek = (value: number) => {
    const el = audioRef.current;
    if (!el) return;
    el.currentTime = value;
    setCurrent(value);
  };

  if (failed) {
    return <div className="audio-player error">{t('audio.unavailable')}</div>;
  }

  const usableTotal = total > 0 ? total : Math.max(1, duration ?? 1);
  const progress = Math.min(100, (current / usableTotal) * 100);

  return (
    <div className="audio-player">
      <button
        type="button"
        className="audio-play-btn"
        onClick={toggle}
        disabled={!url}
        aria-label={playing ? t('audio.pause') : t('audio.play')}
      >
        <Icon name={playing ? 'pause' : 'play'} size={18} />
      </button>
      <div className="audio-track">
        <input
          type="range"
          className="audio-range"
          min={0}
          max={usableTotal}
          step={0.1}
          value={Math.min(current, usableTotal)}
          onChange={(e) => seek(Number(e.target.value))}
          aria-label={t('audio.position')}
          style={{ ['--progress' as string]: `${progress}%` }}
        />
        <div className="audio-times">
          <span>{formatDuration(current)}</span>
          <span>{formatDuration(usableTotal)}</span>
        </div>
      </div>
      {url && (
        <audio
          ref={audioRef}
          src={url}
          preload="metadata"
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) setTotal(d);
            else if (duration) setTotal(duration);
          }}
          onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={(e) => {
            setPlaying(false);
            setCurrent(0);
            e.currentTarget.currentTime = 0;
          }}
        />
      )}
    </div>
  );
}
