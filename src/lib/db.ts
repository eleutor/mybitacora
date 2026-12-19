import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { AudioRecord, DayRecord, EntryRecord, PhotoBlobRecord, PhotoRecord } from '../types';

interface JournalDB extends DBSchema {
  days: { key: string; value: DayRecord };
  entries: { key: string; value: EntryRecord; indexes: { 'by-date': string } };
  audios: { key: string; value: AudioRecord };
  photos: { key: string; value: PhotoRecord; indexes: { 'by-date': string } };
  photoBlobs: { key: string; value: PhotoBlobRecord };
}

let dbPromise: Promise<IDBPDatabase<JournalDB>> | null = null;

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<JournalDB>('mybitacora', 2, {
      upgrade(db, oldVersion) {
        if (oldVersion < 1) {
          db.createObjectStore('days', { keyPath: 'date' });
          const entries = db.createObjectStore('entries', { keyPath: 'id' });
          entries.createIndex('by-date', 'date');
          db.createObjectStore('audios', { keyPath: 'id' });
        }
        if (oldVersion < 2) {
          const photos = db.createObjectStore('photos', { keyPath: 'id' });
          photos.createIndex('by-date', 'date');
          db.createObjectStore('photoBlobs', { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
}

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function loadDays(): Promise<DayRecord[]> {
  const all = await (await getDB()).getAll('days');
  return all.map((d) => ({ ...d, goodThing: d.goodThing ?? '', summary: d.summary ?? '' }));
}

export async function loadEntries(): Promise<EntryRecord[]> {
  const all = await (await getDB()).getAll('entries');
  return all.sort((a, b) => a.createdAt - b.createdAt);
}

export async function putDay(day: DayRecord): Promise<void> {
  await (await getDB()).put('days', day);
}

export async function deleteDay(date: string): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['days', 'entries', 'audios', 'photos', 'photoBlobs'], 'readwrite');
  await tx.objectStore('days').delete(date);
  const entries = await tx.objectStore('entries').index('by-date').getAll(date);
  for (const e of entries) {
    await tx.objectStore('entries').delete(e.id);
    if (e.audioId) await tx.objectStore('audios').delete(e.audioId);
  }
  const photos = await tx.objectStore('photos').index('by-date').getAll(date);
  for (const p of photos) {
    await tx.objectStore('photos').delete(p.id);
    await tx.objectStore('photoBlobs').delete(p.id);
  }
  await tx.done;
}

export async function putEntry(entry: EntryRecord, audio?: AudioRecord): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['entries', 'audios'], 'readwrite');
  if (audio) await tx.objectStore('audios').put(audio);
  await tx.objectStore('entries').put(entry);
  await tx.done;
}

export async function deleteEntry(entry: EntryRecord): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['entries', 'audios'], 'readwrite');
  await tx.objectStore('entries').delete(entry.id);
  if (entry.audioId) await tx.objectStore('audios').delete(entry.audioId);
  await tx.done;
}

export async function getAudio(id: string): Promise<AudioRecord | undefined> {
  return (await getDB()).get('audios', id);
}

export async function getAllAudios(): Promise<AudioRecord[]> {
  return (await getDB()).getAll('audios');
}

export async function loadPhotos(): Promise<PhotoRecord[]> {
  const all = await (await getDB()).getAll('photos');
  return all.sort((a, b) => a.createdAt - b.createdAt);
}

export async function putPhoto(photo: PhotoRecord, blob: Blob): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['photos', 'photoBlobs'], 'readwrite');
  await tx.objectStore('photos').put(photo);
  await tx.objectStore('photoBlobs').put({ id: photo.id, blob });
  await tx.done;
}

export async function deletePhoto(photo: PhotoRecord): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['photos', 'photoBlobs'], 'readwrite');
  await tx.objectStore('photos').delete(photo.id);
  await tx.objectStore('photoBlobs').delete(photo.id);
  await tx.done;
}

export async function getPhotoBlob(id: string): Promise<Blob | undefined> {
  const record = await (await getDB()).get('photoBlobs', id);
  return record?.blob;
}

export async function getAllPhotoBlobs(): Promise<PhotoBlobRecord[]> {
  return (await getDB()).getAll('photoBlobs');
}

export async function clearAll(): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['days', 'entries', 'audios', 'photos', 'photoBlobs'], 'readwrite');
  await Promise.all([
    tx.objectStore('days').clear(),
    tx.objectStore('entries').clear(),
    tx.objectStore('audios').clear(),
    tx.objectStore('photos').clear(),
    tx.objectStore('photoBlobs').clear(),
  ]);
  await tx.done;
}

export async function replaceAll(
  days: DayRecord[],
  entries: EntryRecord[],
  audios: AudioRecord[],
  photos: PhotoRecord[] = [],
  photoBlobs: PhotoBlobRecord[] = [],
): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['days', 'entries', 'audios', 'photos', 'photoBlobs'], 'readwrite');
  await tx.objectStore('days').clear();
  await tx.objectStore('entries').clear();
  await tx.objectStore('audios').clear();
  await tx.objectStore('photos').clear();
  await tx.objectStore('photoBlobs').clear();
  for (const d of days) await tx.objectStore('days').put(d);
  for (const e of entries) await tx.objectStore('entries').put(e);
  for (const a of audios) await tx.objectStore('audios').put(a);
  for (const p of photos) await tx.objectStore('photos').put(p);
  for (const b of photoBlobs) await tx.objectStore('photoBlobs').put(b);
  await tx.done;
}
