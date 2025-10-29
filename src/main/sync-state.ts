import { app } from 'electron';
import * as path from 'path';
import * as fs from 'fs/promises';

export interface SyncRecord {
  timestamp: number;
  localPath: string;
  googleMediaItemId?: string; // filled on success
  error?: string;               // filled on failure
  retries: number;
}

export interface SyncHistory {
  lastSync: number | null;
  records: SyncRecord[];
}

const SYNC_STATE_FILE = path.join(app.getPath('userData'), 'sync-history.json');

async function loadHistory(): Promise<SyncHistory> {
  try {
    const data = await fs.readFile(SYNC_STATE_FILE, 'utf-8');
    return JSON.parse(data) as SyncHistory;
  } catch {
    return { lastSync: null, records: [] };
  }
}

async function saveHistory(history: SyncHistory): Promise<void> {
  await fs.mkdir(path.dirname(SYNC_STATE_FILE), { recursive: true });
  await fs.writeFile(SYNC_STATE_FILE, JSON.stringify(history, null, 2));
}

export async function recordSyncAttempt(
  localPath: string,
  googleMediaItemId?: string,
  error?: string
): Promise<void> {
  const history = await loadHistory();
  const existing = history.records.find(r => r.localPath === localPath);
  if (existing) {
    existing.timestamp = Date.now();
    existing.googleMediaItemId = googleMediaItemId;
    existing.error = error;
    existing.retries += 1;
  } else {
    history.records.push({
      timestamp: Date.now(),
      localPath,
      googleMediaItemId,
      error,
      retries: error ? 1 : 0,
    });
  }
  history.lastSync = Date.now();
  await saveHistory(history);
}

export async function getUnsyncedPaths(candidatePaths: string[]): Promise<string[]> {
  const history = await loadHistory();
  const synced = new Set(
    history.records.filter(r => r.googleMediaItemId && !r.error).map(r => r.localPath)
  );
  return candidatePaths.filter(p => !synced.has(p));
}

export async function getFailedPaths(): Promise<string[]> {
  const history = await loadHistory();
  return history.records
    .filter(r => r.error && r.retries < 3)
    .sort((a, b) => a.retries - b.retries) // oldest retries first
    .map(r => r.localPath);
}

export async function clearSyncHistory(): Promise<void> {
  await saveHistory({ lastSync: null, records: [] });
}
