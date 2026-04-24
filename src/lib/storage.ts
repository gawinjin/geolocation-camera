import Dexie, { type Table } from 'dexie';
import type { Capture } from '../types';

class GeoCamDb extends Dexie {
  captures!: Table<Capture, string>;

  constructor() {
    super('geocam');
    this.version(1).stores({ captures: 'id, createdAt' });
  }
}

export const db = new GeoCamDb();

export async function saveCapture(capture: Capture): Promise<void> {
  await db.captures.put(capture);
}

export async function listCaptures(): Promise<Capture[]> {
  return db.captures.orderBy('createdAt').reverse().toArray();
}

export async function getCapture(id: string): Promise<Capture | undefined> {
  return db.captures.get(id);
}

export async function deleteCapture(id: string): Promise<void> {
  await db.captures.delete(id);
}

export async function wipeAllCaptures(): Promise<void> {
  await db.captures.clear();
}

export async function storageUsage(): Promise<{ usage: number; quota: number } | null> {
  if (!navigator.storage?.estimate) return null;
  const estimate = await navigator.storage.estimate();
  return { usage: estimate.usage ?? 0, quota: estimate.quota ?? 0 };
}
