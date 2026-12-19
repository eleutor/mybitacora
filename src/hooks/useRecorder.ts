import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getSpeechRecognition,
  pickAudioMime,
  transcribeWithWhisper,
  type SpeechRecognitionLike,
} from '../lib/speech';
import { getApiKey } from '../lib/settings';

export interface RecordingResult {
  blob: Blob;
  mime: string;
  duration: number;
  transcript: string;
  warning: string | null;
}

export type RecorderStatus = 'idle' | 'starting' | 'recording' | 'processing';

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function useRecorder() {
  const [status, setStatus] = useState<RecorderStatus>('idle');
  const [elapsed, setElapsed] = useState(0);
  const [finalText, setFinalText] = useState('');
  const [interimText, setInterimText] = useState('');
  const [liveNotice, setLiveNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const speechSupported = getSpeechRecognition() !== null;

  const statusRef = useRef<RecorderStatus>('idle');
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const mimeRef = useRef('audio/webm');
  const startTsRef = useRef(0);
  const finalTextRef = useRef('');
  const interimTextRef = useRef('');
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const wantRecognitionRef = useRef(false);
  const speechBlockedRef = useRef(false);
  const restartTimerRef = useRef<number | null>(null);
  const stopResolveRef = useRef<((result: RecordingResult | null) => void) | null>(null);

  const setStatusBoth = useCallback((next: RecorderStatus) => {
    statusRef.current = next;
    setStatus(next);
  }, []);

  const clearRestartTimer = useCallback(() => {
    if (restartTimerRef.current != null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
  }, []);

  const cleanupAudio = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    mediaRecorderRef.current = null;
  }, []);

  const finishRecording = useCallback(
    async (blob: Blob) => {
      const duration = Math.max(1, Math.round((Date.now() - startTsRef.current) / 1000));
      let transcript = finalTextRef.current.trim();
      let warning: string | null = null;

      if (!transcript) {
        const apiKey = getApiKey();
        if (apiKey) {
          setLiveNotice('Transcribiendo con IA…');
          try {
            transcript = await transcribeWithWhisper(blob, apiKey, mimeRef.current);
          } catch (err) {
            warning = `No se pudo transcribir automáticamente: ${(err as Error).message}. Puedes escribir la transcripción a mano.`;
          }
        } else if (!getSpeechRecognition() || speechBlockedRef.current) {
          warning =
            'No se pudo transcribir automáticamente. Puedes escribir la transcripción a mano al guardar.';
        }
      }

      cleanupAudio();
      setFinalText('');
      setInterimText('');
      finalTextRef.current = '';
      interimTextRef.current = '';
      setStatusBoth('idle');
      setElapsed(0);

      const resolve = stopResolveRef.current;
      stopResolveRef.current = null;
      resolve?.({
        blob,
        mime: mimeRef.current,
        duration,
        transcript,
        warning,
      });
    },
    [cleanupAudio, setStatusBoth],
  );

  const startRecognition = useCallback(() => {
    const Ctor = getSpeechRecognition();
    if (!Ctor) return;
    wantRecognitionRef.current = true;

    const launch = () => {
      if (!wantRecognitionRef.current) return;
      let rec: SpeechRecognitionLike;
      try {
        rec = new Ctor();
      } catch {
        speechBlockedRef.current = true;
        return;
      }
      rec.lang = 'es-ES';
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      rec.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result[0]?.transcript ?? '';
          if (result.isFinal) {
            const cleaned = text.trim();
            if (cleaned) {
              finalTextRef.current = finalTextRef.current
                ? `${finalTextRef.current} ${cleaned}`
                : cleaned;
            }
          } else {
            interim += text;
          }
        }
        interimTextRef.current = interim;
        setFinalText(finalTextRef.current);
        setInterimText(interim);
      };

      rec.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          wantRecognitionRef.current = false;
          speechBlockedRef.current = true;
          setLiveNotice(
            'El navegador no permite la transcripción automática. El audio se guardará igualmente.',
          );
        } else if (event.error === 'network' || event.error === 'audio-capture' || event.error === 'language-not-supported') {
          wantRecognitionRef.current = false;
          speechBlockedRef.current = true;
          setLiveNotice(
            'La transcripción en vivo no está disponible ahora. El audio se guardará igualmente.',
          );
        }
      };

      rec.onend = () => {
        if (recognitionRef.current === rec) recognitionRef.current = null;
        interimTextRef.current = '';
        setInterimText('');
        if (wantRecognitionRef.current && !speechBlockedRef.current) {
          clearRestartTimer();
          restartTimerRef.current = window.setTimeout(() => {
            restartTimerRef.current = null;
            if (wantRecognitionRef.current) launch();
          }, 150);
        }
      };

      recognitionRef.current = rec;
      try {
        rec.start();
      } catch {
        if (wantRecognitionRef.current) {
          clearRestartTimer();
          restartTimerRef.current = window.setTimeout(() => {
            restartTimerRef.current = null;
            if (wantRecognitionRef.current) launch();
          }, 300);
        }
      }
    };

    launch();
  }, [clearRestartTimer]);

  const start = useCallback(async () => {
    if (statusRef.current !== 'idle') return;
    setError(null);
    setLiveNotice(null);

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('No se puede grabar audio aquí. Prueba con Chrome, Edge o Safari actualizado.');
      return;
    }

    setStatusBoth('starting');
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
    } catch (err) {
      const name = (err as DOMException)?.name;
      if (name === 'NotAllowedError' || name === 'SecurityError') {
        setError(
          'Permiso de micrófono denegado. Actívalo en los ajustes del sistema (o del navegador) para poder grabar.',
        );
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setError('No se encontró ningún micrófono disponible.');
      } else {
        setError('No se pudo acceder al micrófono. Comprueba que está conectado y disponible.');
      }
      setStatusBoth('idle');
      return;
    }

    if ((statusRef.current as RecorderStatus) !== 'starting') {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }

    streamRef.current = stream;
    const preferred = pickAudioMime();
    let recorder: MediaRecorder;
    try {
      recorder = preferred ? new MediaRecorder(stream, { mimeType: preferred }) : new MediaRecorder(stream);
    } catch {
      try {
        recorder = new MediaRecorder(stream);
      } catch {
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        setError('Tu navegador no permite grabar audio.');
        setStatusBoth('idle');
        return;
      }
    }

    mimeRef.current = recorder.mimeType || preferred || 'audio/webm';
    chunksRef.current = [];
    finalTextRef.current = '';
    interimTextRef.current = '';
    speechBlockedRef.current = false;
    setFinalText('');
    setInterimText('');
    setElapsed(0);

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: mimeRef.current });
      chunksRef.current = [];
      void finishRecording(blob);
    };
    recorder.onerror = () => {
      setError('Hubo un problema durante la grabación.');
    };

    mediaRecorderRef.current = recorder;
    try {
      recorder.start(1000);
    } catch {
      cleanupAudio();
      setError('No se pudo iniciar la grabación.');
      setStatusBoth('idle');
      return;
    }

    startTsRef.current = Date.now();
    setStatusBoth('recording');
    startRecognition();
  }, [cleanupAudio, finishRecording, setStatusBoth, startRecognition]);

  const stop = useCallback(async (): Promise<RecordingResult | null> => {
    if (statusRef.current !== 'recording' || !mediaRecorderRef.current) return null;
    setStatusBoth('processing');
    wantRecognitionRef.current = false;
    clearRestartTimer();
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    recognitionRef.current = null;

    // Give the speech recognizer a moment to deliver the final phrase.
    await delay(350);

    return new Promise<RecordingResult | null>((resolve) => {
      stopResolveRef.current = resolve;
      const rec = mediaRecorderRef.current;
      if (!rec || rec.state === 'inactive') {
        stopResolveRef.current = null;
        cleanupAudio();
        setStatusBoth('idle');
        resolve(null);
        return;
      }
      rec.stop();
    });
  }, [cleanupAudio, clearRestartTimer, setStatusBoth]);

  const cancel = useCallback(() => {
    wantRecognitionRef.current = false;
    clearRestartTimer();
    try {
      recognitionRef.current?.abort();
    } catch {
      // ignore
    }
    recognitionRef.current = null;
    const rec = mediaRecorderRef.current;
    if (rec) {
      rec.ondataavailable = null;
      rec.onstop = null;
      if (rec.state !== 'inactive') {
        try {
          rec.stop();
        } catch {
          // ignore
        }
      }
    }
    cleanupAudio();
    chunksRef.current = [];
    finalTextRef.current = '';
    interimTextRef.current = '';
    setFinalText('');
    setInterimText('');
    setElapsed(0);
    setLiveNotice(null);
    setStatusBoth('idle');
    const resolve = stopResolveRef.current;
    stopResolveRef.current = null;
    resolve?.(null);
  }, [cleanupAudio, clearRestartTimer, setStatusBoth]);

  useEffect(() => {
    if (status !== 'recording') return;
    const id = window.setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTsRef.current) / 1000));
    }, 200);
    return () => window.clearInterval(id);
  }, [status]);

  useEffect(() => {
    return () => {
      statusRef.current = 'idle';
      wantRecognitionRef.current = false;
      if (restartTimerRef.current != null) window.clearTimeout(restartTimerRef.current);
      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore
      }
      const rec = mediaRecorderRef.current;
      if (rec) {
        rec.ondataavailable = null;
        rec.onstop = null;
        if (rec.state !== 'inactive') {
          try {
            rec.stop();
          } catch {
            // ignore
          }
        }
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const transcript = `${finalText}${interimText ? `${finalText ? ' ' : ''}${interimText}` : ''}`;

  return {
    status,
    elapsed,
    transcript,
    liveNotice,
    error,
    speechSupported,
    start,
    stop,
    cancel,
    clearError: () => setError(null),
  };
}
