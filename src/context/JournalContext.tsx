import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { AudioRecord, DayRecord, EntryRecord, PhotoRecord } from '../types';
import * as db from '../lib/db';
import { prepareImage } from '../lib/images';

export interface AddPhotosResult {
  added: number;
  skipped: number;
  error?: string;
}

interface JournalContextValue {
  loading: boolean;
  days: Record<string, DayRecord>;
  entries: EntryRecord[];
  entriesByDate: Record<string, EntryRecord[]>;
  photos: PhotoRecord[];
  photosByDate: Record<string, PhotoRecord[]>;
  updateDay: (
    date: string,
    patch: Partial<Pick<DayRecord, 'rating' | 'summary' | 'goodThing'>>,
  ) => Promise<void>;
  addTextEntry: (date: string, text: string) => Promise<void>;
  addAudioEntry: (input: {
    date: string;
    text: string;
    blob: Blob;
    mime: string;
    duration: number;
  }) => Promise<EntryRecord>;
  updateEntryText: (entryId: string, text: string) => Promise<void>;
  removeEntry: (entryId: string) => Promise<void>;
  addPhotos: (date: string, files: File[]) => Promise<AddPhotosResult>;
  removePhoto: (photoId: string) => Promise<void>;
  removeDay: (date: string) => Promise<void>;
  refresh: () => Promise<void>;
}

const JournalContext = createContext<JournalContextValue | null>(null);

function sortEntries(list: EntryRecord[]): EntryRecord[] {
  return [...list].sort((a, b) => a.createdAt - b.createdAt);
}

function sortPhotos(list: PhotoRecord[]): PhotoRecord[] {
  return [...list].sort((a, b) => a.createdAt - b.createdAt);
}

export function JournalProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState<Record<string, DayRecord>>({});
  const [entries, setEntries] = useState<EntryRecord[]>([]);
  const [photos, setPhotos] = useState<PhotoRecord[]>([]);
  const daysRef = useRef(days);
  const entriesRef = useRef(entries);
  const photosRef = useRef(photos);
  daysRef.current = days;
  entriesRef.current = entries;
  photosRef.current = photos;

  const refresh = useCallback(async () => {
    const [allDays, allEntries, allPhotos] = await Promise.all([
      db.loadDays(),
      db.loadEntries(),
      db.loadPhotos(),
    ]);
    const map: Record<string, DayRecord> = {};
    for (const d of allDays) map[d.date] = d;
    daysRef.current = map;
    entriesRef.current = allEntries;
    photosRef.current = allPhotos;
    setDays(map);
    setEntries(allEntries);
    setPhotos(allPhotos);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [allDays, allEntries, allPhotos] = await Promise.all([
          db.loadDays(),
          db.loadEntries(),
          db.loadPhotos(),
        ]);
        if (cancelled) return;
        const map: Record<string, DayRecord> = {};
        for (const d of allDays) map[d.date] = d;
        daysRef.current = map;
        entriesRef.current = allEntries;
        photosRef.current = allPhotos;
        setDays(map);
        setEntries(allEntries);
        setPhotos(allPhotos);
      } catch (err) {
        console.error('No se pudieron cargar los datos', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const entriesByDate = useMemo(() => {
    const map: Record<string, EntryRecord[]> = {};
    for (const e of entries) {
      (map[e.date] ??= []).push(e);
    }
    return map;
  }, [entries]);

  const photosByDate = useMemo(() => {
    const map: Record<string, PhotoRecord[]> = {};
    for (const p of photos) {
      (map[p.date] ??= []).push(p);
    }
    return map;
  }, [photos]);

  const updateDay = useCallback<JournalContextValue['updateDay']>(async (date, patch) => {
    const existing: DayRecord =
      daysRef.current[date] ?? { date, rating: null, summary: '', goodThing: '', updatedAt: 0 };
    const next: DayRecord = { ...existing, ...patch, date, updatedAt: Date.now() };
    daysRef.current = { ...daysRef.current, [date]: next };
    setDays(daysRef.current);
    await db.putDay(next);
  }, []);

  const addTextEntry = useCallback<JournalContextValue['addTextEntry']>(async (date, text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const entry: EntryRecord = {
      id: db.newId(),
      date,
      type: 'text',
      text: trimmed,
      createdAt: Date.now(),
    };
    await db.putEntry(entry);
    entriesRef.current = sortEntries([...entriesRef.current, entry]);
    setEntries(entriesRef.current);
  }, []);

  const addAudioEntry = useCallback<JournalContextValue['addAudioEntry']>(async (input) => {
    const now = Date.now();
    const audioId = db.newId();
    const entry: EntryRecord = {
      id: db.newId(),
      date: input.date,
      type: 'audio',
      text: input.text.trim(),
      createdAt: now,
      audioId,
      duration: input.duration,
    };
    const audio: AudioRecord = {
      id: audioId,
      blob: input.blob,
      mime: input.mime,
      createdAt: now,
    };
    await db.putEntry(entry, audio);
    entriesRef.current = sortEntries([...entriesRef.current, entry]);
    setEntries(entriesRef.current);
    return entry;
  }, []);

  const updateEntryText = useCallback<JournalContextValue['updateEntryText']>(
    async (entryId, text) => {
      const target = entriesRef.current.find((e) => e.id === entryId);
      if (!target) return;
      const updated: EntryRecord = { ...target, text: text.trim() };
      await db.putEntry(updated);
      entriesRef.current = entriesRef.current.map((e) => (e.id === entryId ? updated : e));
      setEntries(entriesRef.current);
    },
    [],
  );

  const removeEntry = useCallback<JournalContextValue['removeEntry']>(async (entryId) => {
    const target = entriesRef.current.find((e) => e.id === entryId);
    if (!target) return;
    await db.deleteEntry(target);
    entriesRef.current = entriesRef.current.filter((e) => e.id !== entryId);
    setEntries(entriesRef.current);
  }, []);

  const addPhotos = useCallback<JournalContextValue['addPhotos']>(async (date, files) => {
    let added = 0;
    let skipped = 0;
    const created: PhotoRecord[] = [];
    const flushCreated = () => {
      if (created.length === 0) return;
      photosRef.current = sortPhotos([...photosRef.current, ...created]);
      setPhotos(photosRef.current);
    };

    for (const file of files) {
      if (!file.type.startsWith('image/')) {
        skipped++;
        continue;
      }
      try {
        const prepared = await prepareImage(file);
        const photo: PhotoRecord = {
          id: db.newId(),
          date,
          mime: prepared.mime,
          name: file.name || 'foto',
          createdAt: Date.now(),
        };
        await db.putPhoto(photo, prepared.blob);
        created.push(photo);
        added++;
      } catch (err) {
        if (err instanceof Error && err.message.includes('no es una imagen')) {
          skipped++;
          continue;
        }
        flushCreated();
        return {
          added,
          skipped,
          error: `No se ${added === 1 ? 'pudo guardar una foto' : 'pudieron guardar todas las fotos'}. Puede que no quede espacio suficiente en el navegador.`,
        };
      }
    }
    flushCreated();
    return { added, skipped };
  }, []);

  const removePhoto = useCallback<JournalContextValue['removePhoto']>(async (photoId) => {
    const target = photosRef.current.find((p) => p.id === photoId);
    if (!target) return;
    await db.deletePhoto(target);
    photosRef.current = photosRef.current.filter((p) => p.id !== photoId);
    setPhotos(photosRef.current);
  }, []);

  const removeDay = useCallback<JournalContextValue['removeDay']>(async (date) => {
    await db.deleteDay(date);
    const nextDays = { ...daysRef.current };
    delete nextDays[date];
    daysRef.current = nextDays;
    setDays(nextDays);
    entriesRef.current = entriesRef.current.filter((e) => e.date !== date);
    setEntries(entriesRef.current);
    photosRef.current = photosRef.current.filter((p) => p.date !== date);
    setPhotos(photosRef.current);
  }, []);

  const value = useMemo<JournalContextValue>(
    () => ({
      loading,
      days,
      entries,
      entriesByDate,
      photos,
      photosByDate,
      updateDay,
      addTextEntry,
      addAudioEntry,
      updateEntryText,
      removeEntry,
      addPhotos,
      removePhoto,
      removeDay,
      refresh,
    }),
    [
      loading,
      days,
      entries,
      entriesByDate,
      photos,
      photosByDate,
      updateDay,
      addTextEntry,
      addAudioEntry,
      updateEntryText,
      removeEntry,
      addPhotos,
      removePhoto,
      removeDay,
      refresh,
    ],
  );

  return <JournalContext.Provider value={value}>{children}</JournalContext.Provider>;
}

export function useJournal(): JournalContextValue {
  const ctx = useContext(JournalContext);
  if (!ctx) throw new Error('useJournal must be used inside JournalProvider');
  return ctx;
}
