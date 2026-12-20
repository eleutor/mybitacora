import type {
  AudioRecord,
  BackupFile,
  DayRecord,
  EntryRecord,
  EntryType,
  PhotoBlobRecord,
  PhotoRecord,
} from '../types';
import * as db from './db';
import { tr } from './i18n';

const MAX_BACKUP_BYTES = 256 * 1024 * 1024;
const MAX_MEDIA_BYTES = 64 * 1024 * 1024;
const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const MEDIA_MIME_RE = /^(audio|image)\/[a-z0-9.+-]+$/;

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error(tr('backup.readError')));
    reader.readAsDataURL(blob);
  });
}

function isValidDateKey(value: unknown): value is string {
  if (typeof value !== 'string' || !DATE_KEY_RE.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

function safeString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function safeTimestamp(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? value
    : Date.now();
}

function safeId(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 && value.length <= 128
    ? value
    : null;
}

function safeRating(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  const rounded = Math.round(value);
  return rounded >= 1 && rounded <= 5 ? rounded : null;
}

/**
 * Parses a backup media entry without using fetch(): only base64 data URLs of the
 * expected media kind are accepted, with a hard decoded-size limit. This avoids
 * network requests (and CSP surprises) and rejects arbitrary stored blobs.
 */
function dataUrlToBlob(dataUrl: unknown, expected: 'audio' | 'image'): Blob {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) {
    throw new Error(tr('backup.invalidMedia'));
  }
  const comma = dataUrl.indexOf(',');
  if (comma < 0) throw new Error(tr('backup.invalidMedia'));
  const header = dataUrl.slice(5, comma);
  const parts = header.split(';');
  const mime = (parts.shift() ?? '').trim().toLowerCase();
  const isBase64 = parts.some((part) => part.trim().toLowerCase() === 'base64');
  if (!isBase64 || !mime.startsWith(`${expected}/`) || !MEDIA_MIME_RE.test(mime)) {
    throw new Error(tr('backup.invalidMedia'));
  }

  const payload = dataUrl.slice(comma + 1).replace(/\s+/g, '');
  const maxBase64Length = Math.ceil(MAX_MEDIA_BYTES / 3) * 4 + 4;
  if (payload.length > maxBase64Length) throw new Error(tr('backup.invalidMedia'));

  let binary: string;
  try {
    binary = atob(payload);
  } catch {
    throw new Error(tr('backup.invalidMedia'));
  }
  if (binary.length > MAX_MEDIA_BYTES) throw new Error(tr('backup.invalidMedia'));

  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

export async function buildBackup(): Promise<BackupFile> {
  const [days, entries, audios, photos, photoBlobs] = await Promise.all([
    db.loadDays(),
    db.loadEntries(),
    db.getAllAudios(),
    db.loadPhotos(),
    db.getAllPhotoBlobs(),
  ]);
  const audioOut: BackupFile['audios'] = [];
  for (const a of audios) {
    audioOut.push({
      id: a.id,
      mime: a.mime,
      createdAt: a.createdAt,
      dataUrl: await blobToDataUrl(a.blob),
    });
  }
  const blobById = new Map(photoBlobs.map((p) => [p.id, p.blob]));
  const photosOut: NonNullable<BackupFile['photos']> = [];
  for (const p of photos) {
    const blob = blobById.get(p.id);
    if (!blob) continue;
    photosOut.push({
      id: p.id,
      date: p.date,
      mime: p.mime,
      name: p.name,
      createdAt: p.createdAt,
      dataUrl: await blobToDataUrl(blob),
    });
  }
  return {
    app: 'mybitacora',
    version: 1,
    exportedAt: new Date().toISOString(),
    days,
    entries,
    audios: audioOut,
    photos: photosOut,
  };
}

export async function downloadBackup(): Promise<void> {
  const backup = await buildBackup();
  const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `mi-bitacora-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function importBackupFile(
  file: File,
): Promise<{ days: number; entries: number; photos: number }> {
  if (file.size > MAX_BACKUP_BYTES) {
    throw new Error(tr('backup.tooLarge'));
  }
  const text = await file.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error(tr('backup.invalidJson'));
  }
  if (!parsed || typeof parsed !== 'object') {
    throw new Error(tr('backup.invalidBackup'));
  }
  const data = parsed as Partial<BackupFile>;
  if (
    data.app !== 'mybitacora' ||
    !Array.isArray(data.days) ||
    !Array.isArray(data.entries) ||
    (data.audios !== undefined && !Array.isArray(data.audios)) ||
    (data.photos !== undefined && !Array.isArray(data.photos))
  ) {
    throw new Error(tr('backup.invalidBackup'));
  }

  const days: DayRecord[] = [];
  const seenDays = new Set<string>();
  for (const raw of data.days) {
    if (!raw || typeof raw !== 'object') continue;
    const day = raw as Partial<DayRecord>;
    if (!isValidDateKey(day.date) || seenDays.has(day.date)) continue;
    seenDays.add(day.date);
    days.push({
      date: day.date,
      rating: safeRating(day.rating),
      summary: safeString(day.summary),
      goodThing: safeString(day.goodThing),
      updatedAt: safeTimestamp(day.updatedAt),
    });
  }

  const entries: EntryRecord[] = [];
  const seenEntries = new Set<string>();
  for (const raw of data.entries) {
    if (!raw || typeof raw !== 'object') continue;
    const entry = raw as Partial<EntryRecord>;
    const id = safeId(entry.id);
    if (!id || seenEntries.has(id) || !isValidDateKey(entry.date)) continue;
    seenEntries.add(id);
    const type: EntryType = entry.type === 'audio' ? 'audio' : 'text';
    const audioId = type === 'audio' ? safeId(entry.audioId) : null;
    const duration =
      typeof entry.duration === 'number' &&
      Number.isFinite(entry.duration) &&
      entry.duration >= 0
        ? entry.duration
        : undefined;
    entries.push({
      id,
      date: entry.date,
      type,
      text: safeString(entry.text),
      createdAt: safeTimestamp(entry.createdAt),
      ...(audioId ? { audioId } : {}),
      ...(duration !== undefined ? { duration } : {}),
    });
  }

  const audios: AudioRecord[] = [];
  const seenAudios = new Set<string>();
  for (const raw of data.audios ?? []) {
    if (!raw || typeof raw !== 'object') continue;
    const audio = raw as Partial<BackupFile['audios'][number]>;
    const id = safeId(audio.id);
    if (!id || seenAudios.has(id)) continue;
    const blob = dataUrlToBlob(audio.dataUrl, 'audio');
    audios.push({
      id,
      blob,
      mime: blob.type || 'audio/webm',
      createdAt: safeTimestamp(audio.createdAt),
    });
    seenAudios.add(id);
  }

  const photos: PhotoRecord[] = [];
  const photoBlobs: PhotoBlobRecord[] = [];
  const seenPhotos = new Set<string>();
  for (const raw of data.photos ?? []) {
    if (!raw || typeof raw !== 'object') continue;
    const photo = raw as Partial<NonNullable<BackupFile['photos']>[number]>;
    const id = safeId(photo.id);
    if (!id || seenPhotos.has(id) || !isValidDateKey(photo.date)) continue;
    const blob = dataUrlToBlob(photo.dataUrl, 'image');
    const name = safeString(photo.name).trim();
    photos.push({
      id,
      date: photo.date,
      mime: blob.type || 'image/jpeg',
      name: name ? name.slice(0, 255) : 'foto',
      createdAt: safeTimestamp(photo.createdAt),
    });
    photoBlobs.push({ id, blob });
    seenPhotos.add(id);
  }

  await db.replaceAll(days, entries, audios, photos, photoBlobs);
  return { days: days.length, entries: entries.length, photos: photos.length };
}
