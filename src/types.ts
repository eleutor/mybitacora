export type EntryType = 'text' | 'audio';

export interface DayRecord {
  date: string; // YYYY-MM-DD (local)
  rating: number | null; // 1..5
  summary: string;
  goodThing: string; // "algo bueno del día"
  updatedAt: number;
}

export interface EntryRecord {
  id: string;
  date: string;
  type: EntryType;
  text: string;
  createdAt: number;
  audioId?: string;
  duration?: number; // seconds
}

export interface AudioRecord {
  id: string;
  blob: Blob;
  mime: string;
  createdAt: number;
}

export interface PhotoRecord {
  id: string;
  date: string;
  mime: string;
  name: string;
  createdAt: number;
}

export interface PhotoBlobRecord {
  id: string;
  blob: Blob;
}

export interface BackupFile {
  app: 'mybitacora';
  version: 1;
  exportedAt: string;
  days: DayRecord[];
  entries: EntryRecord[];
  audios: { id: string; mime: string; createdAt: number; dataUrl: string }[];
  photos?: { id: string; date: string; mime: string; name: string; createdAt: number; dataUrl: string }[];
}
