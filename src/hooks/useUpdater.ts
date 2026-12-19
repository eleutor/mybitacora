import { useCallback, useEffect, useRef, useState } from 'react';
import { isTauri } from '@tauri-apps/api/core';
import type { Update } from '@tauri-apps/plugin-updater';

const AUTO_CHECK_KEY = 'mybitacora.updates.lastAutoCheck';
const AUTO_CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000;
const CHECK_TIMEOUT_MS = 15000;
const AUTO_CHECK_DELAY_MS = 1800;

export type UpdatePhase =
  | 'idle'
  | 'checking'
  | 'available'
  | 'up-to-date'
  | 'downloading'
  | 'installing'
  | 'restarting'
  | 'error';

export interface AvailableUpdate {
  version: string;
  notes: string;
  date: string | null;
}

export interface UpdateProgress {
  downloaded: number;
  total: number | null;
}

export interface UpdaterError {
  context: 'check' | 'install';
  message: string;
}

export interface UpdaterController {
  desktop: boolean;
  currentVersion: string;
  phase: UpdatePhase;
  updateInfo: AvailableUpdate | null;
  progress: UpdateProgress | null;
  error: UpdaterError | null;
  dismissed: boolean;
  busy: boolean;
  check: (options?: { silent?: boolean }) => Promise<void>;
  install: () => Promise<void>;
  dismiss: () => void;
}

function describeCheckError(): string {
  return 'No se pudo comprobar si hay actualizaciones. Revisa tu conexión e inténtalo de nuevo.';
}

function describeInstallError(): string {
  return 'No se pudo descargar o instalar la actualización. Comprueba tu conexión e inténtalo de nuevo.';
}

function autoCheckIsDue(): boolean {
  try {
    const last = Number(localStorage.getItem(AUTO_CHECK_KEY) ?? '0');
    return !Number.isFinite(last) || Date.now() - last >= AUTO_CHECK_INTERVAL_MS;
  } catch {
    return true;
  }
}

function markAutoCheck(): void {
  try {
    localStorage.setItem(AUTO_CHECK_KEY, String(Date.now()));
  } catch {
    // Storage unavailable: the next launch will simply check again.
  }
}

export function useUpdater(): UpdaterController {
  const [desktop] = useState(() => isTauri());
  const [currentVersion, setCurrentVersion] = useState(__APP_VERSION__);
  const [phase, setPhase] = useState<UpdatePhase>('idle');
  const [updateInfo, setUpdateInfo] = useState<AvailableUpdate | null>(null);
  const [progress, setProgress] = useState<UpdateProgress | null>(null);
  const [error, setError] = useState<UpdaterError | null>(null);
  const [dismissed, setDismissed] = useState(false);

  const updateRef = useRef<Update | null>(null);
  const busyRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      const pending = updateRef.current;
      updateRef.current = null;
      if (pending) void pending.close().catch(() => {});
    };
  }, []);

  const dropActiveUpdate = useCallback(async () => {
    const pending = updateRef.current;
    updateRef.current = null;
    if (pending) {
      try {
        await pending.close();
      } catch {
        // The resource may already be released after an install attempt.
      }
    }
  }, []);

  const check = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!desktop || busyRef.current) return;
      const silent = options?.silent ?? false;
      busyRef.current = true;

      if (!silent) {
        setPhase('checking');
        setError(null);
      }

      try {
        const [{ check: checkForUpdate }, { getVersion }] = await Promise.all([
          import('@tauri-apps/plugin-updater'),
          import('@tauri-apps/api/app'),
        ]);
        const runningVersion = await getVersion();
        if (mountedRef.current) setCurrentVersion(runningVersion);

        const found = await checkForUpdate({ timeout: CHECK_TIMEOUT_MS });
        markAutoCheck();

        if (found) {
          await dropActiveUpdate();
          updateRef.current = found;
          if (!mountedRef.current) {
            void found.close().catch(() => {});
            return;
          }
          setUpdateInfo({
            version: found.version,
            notes: (found.body ?? '').trim(),
            date: found.date ?? null,
          });
          setProgress(null);
          setDismissed(false);
          setError(null);
          setPhase('available');
        } else {
          await dropActiveUpdate();
          if (!mountedRef.current) return;
          setUpdateInfo(null);
          setProgress(null);
          setError(null);
          setPhase('up-to-date');
        }
      } catch (err) {
        if (!mountedRef.current) return;
        console.warn('No se pudo comprobar si hay actualizaciones:', err);
        if (silent) {
          // A startup check never interrupts with an error. Existing updates stay visible.
          setPhase(updateRef.current ? 'available' : 'idle');
        } else {
          setError({ context: 'check', message: describeCheckError() });
          setPhase(updateRef.current ? 'available' : 'error');
        }
      } finally {
        busyRef.current = false;
      }
    },
    [desktop, dropActiveUpdate],
  );

  const install = useCallback(async () => {
    const pending = updateRef.current;
    if (!desktop || !pending || busyRef.current) return;
    busyRef.current = true;
    setError(null);
    setProgress({ downloaded: 0, total: null });
    setPhase('downloading');

    let downloaded = 0;
    let total: number | null = null;

    try {
      await pending.downloadAndInstall((event) => {
        if (!mountedRef.current) return;
        if (event.event === 'Started') {
          total = event.data.contentLength ?? null;
          setProgress({ downloaded: 0, total });
        } else if (event.event === 'Progress') {
          downloaded += event.data.chunkLength;
          setProgress({ downloaded, total });
        } else if (event.event === 'Finished') {
          setPhase('installing');
        }
      });

      if (mountedRef.current) setPhase('restarting');
      // On Windows the installer restarts the app itself. On macOS/Linux we relaunch here.
      const { relaunch } = await import('@tauri-apps/plugin-process');
      await relaunch();
    } catch (err) {
      console.warn('No se pudo instalar la actualización:', err);
      if (!mountedRef.current) return;
      setError({ context: 'install', message: describeInstallError() });
      setProgress(null);
      setPhase('error');
      busyRef.current = false;
    }
  }, [desktop]);

  const dismiss = useCallback(() => setDismissed(true), []);

  useEffect(() => {
    if (!desktop) return;
    if (!autoCheckIsDue()) return;
    const timer = window.setTimeout(() => {
      void check({ silent: true });
    }, AUTO_CHECK_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [desktop, check]);

  const busy =
    phase === 'checking' ||
    phase === 'downloading' ||
    phase === 'installing' ||
    phase === 'restarting';

  return {
    desktop,
    currentVersion,
    phase,
    updateInfo,
    progress,
    error,
    dismissed,
    busy,
    check,
    install,
    dismiss,
  };
}
