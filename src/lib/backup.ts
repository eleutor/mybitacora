import type {
  AudioRecord,
  BackupFile,
  DayRecord,
  EntryRecord,
  PhotoBlobRecord,
  PhotoRecord,
} from '../types';
import * as db from './db';

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('No se pudo leer el archivo'));
    reader.readAsDataURL(blob);
  });
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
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
  const text = await file.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('El archivo no es un JSON válido.');
  }
  const data = parsed as Partial<BackupFile>;
  if (!data || data.app !== 'mybitacora' || !Array.isArray(data.days) || !Array.isArray(data.entries)) {
    throw new Error('El archivo no es una copia de seguridad de Mi Bitácora.');
  }
  const days: DayRecord[] = data.days.map((d) => ({
    date: String(d.date),
    rating: typeof d.rating === 'number' ? d.rating : null,
    summary: typeof d.summary === 'string' ? d.summary : '',
    goodThing: typeof d.goodThing === 'string' ? d.goodThing : '',
    updatedAt: typeof d.updatedAt === 'number' ? d.updatedAt : Date.now(),
  }));
  const entries: EntryRecord[] = data.entries.map((e) => ({
    id: String(e.id),
    date: String(e.date),
    type: e.type === 'audio' ? 'audio' : 'text',
    text: typeof e.text === 'string' ? e.text : '',
    createdAt: typeof e.createdAt === 'number' ? e.createdAt : Date.now(),
    audioId: typeof e.audioId === 'string' ? e.audioId : undefined,
    duration: typeof e.duration === 'number' ? e.duration : undefined,
  }));
  const audios: AudioRecord[] = [];
  for (const a of data.audios ?? []) {
    if (!a || typeof a.dataUrl !== 'string' || typeof a.id !== 'string') continue;
    const blob = await dataUrlToBlob(a.dataUrl);
    audios.push({
      id: a.id,
      blob,
      mime: typeof a.mime === 'string' ? a.mime : blob.type || 'audio/webm',
      createdAt: typeof a.createdAt === 'number' ? a.createdAt : Date.now(),
    });
  }
  const photos: PhotoRecord[] = [];
  const photoBlobs: PhotoBlobRecord[] = [];
  for (const p of data.photos ?? []) {
    if (!p || typeof p.dataUrl !== 'string' || typeof p.id !== 'string' || typeof p.date !== 'string') {
      continue;
    }
    const blob = await dataUrlToBlob(p.dataUrl);
    photos.push({
      id: p.id,
      date: p.date,
      mime: typeof p.mime === 'string' ? p.mime : blob.type || 'image/jpeg',
      name: typeof p.name === 'string' ? p.name : 'foto',
      createdAt: typeof p.createdAt === 'number' ? p.createdAt : Date.now(),
    });
    photoBlobs.push({ id: p.id, blob });
  }
  await db.replaceAll(days, entries, audios, photos, photoBlobs);
  return { days: days.length, entries: entries.length, photos: photos.length };
}
