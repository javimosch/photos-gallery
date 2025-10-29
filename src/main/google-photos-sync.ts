import { google } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';
import * as fs from 'fs/promises';
import * as path from 'path';
import { ipcMain, BrowserWindow } from 'electron';
import { recordSyncAttempt, getUnsyncedPaths, getFailedPaths } from './sync-state';
import { uploadWithRetry } from './upload-with-retry';

export interface SyncProgress {
  total: number;
  completed: number;
  current: string;
  status: 'idle' | 'syncing' | 'paused' | 'error';
  errors: Array<{ path: string; error: string }>;
  completedPaths?: Set<string>;
}

class GooglePhotosSyncer {
  private progress: SyncProgress = {
    total: 0,
    completed: 0,
    current: '',
    status: 'idle',
    errors: [],
  };
  private oauth: OAuth2Client | null = null;
  private pauseRequested = false;
  private win: BrowserWindow | null = null;

  constructor(oauth: OAuth2Client) {
    this.oauth = oauth;
  }

  async start(images: string[], targetWindow: BrowserWindow) {
    this.win = targetWindow;
    this.pauseRequested = false;
    this.progress = { total: images.length, completed: 0, current: '', status: 'syncing', errors: [] };
    this.broadcast();

    const photos = (google.photoslibrary as any)({ version: 'v1', auth: this.oauth });

    for (const img of images) {
      if (this.pauseRequested) {
        this.progress.status = 'paused';
        this.broadcast();
        return;
      }
      this.progress.current = path.basename(img);
      this.broadcast();
      try {
        const mediaItemId = await uploadWithRetry(photos, img, (attempt, delay) => {
          console.log(`[upload] retry ${attempt} after ${delay}ms for ${img}`);
        });
        await recordSyncAttempt(img, mediaItemId);
        this.progress.completed++;
      } catch (e: any) {
        await recordSyncAttempt(img, undefined, e.message);
        if (e.fatal) {
          this.progress.errors.push({ path: img, error: e.userMessage || e.message });
          if (e.userMessage?.includes('quota')) {
            this.progress.status = 'error';
            this.broadcast();
            return;
          }
        } else {
          this.progress.errors.push({ path: img, error: e.message });
        }
      }
    }
    this.progress.status = 'idle';
    this.broadcast();
  }

  pause() {
    this.pauseRequested = true;
  }

  getProgress(): SyncProgress {
    return this.progress;
  }

  private broadcast() {
    if (this.win && !this.win.isDestroyed()) {
      this.win.webContents.send('sync-progress-update', this.progress);
    }
  }
}

let syncer: GooglePhotosSyncer | null = null;

export function registerGooglePhotosSyncHandlers() {
  ipcMain.handle('start-google-sync', async (_, imagePaths: string[], windowId: number) => {
    const { getAuthenticatedClient } = await import('./google-auth');
    const oauth = getAuthenticatedClient();
    if (!oauth) throw new Error('Not authenticated');
    const win = BrowserWindow.fromId(windowId);
    if (!win) throw new Error('Invalid window');

    const unsyncedPaths = await getUnsyncedPaths(imagePaths);
    const failedPaths = await getFailedPaths(); // Get all failed paths, not just from current selection
    const toSync = [...new Set([...unsyncedPaths, ...failedPaths])];

    if (toSync.length === 0) {
      console.log('No new or failed images to sync.');
      return;
    }

    syncer = new GooglePhotosSyncer(oauth);
    return syncer.start(toSync, win);
  });

  ipcMain.handle('pause-google-sync', () => {
    if (syncer) syncer.pause();
  });

  ipcMain.handle('resume-google-sync', async (_, imagePaths: string[], windowId: number) => {
    const { getAuthenticatedClient } = await import('./google-auth');
    const oauth = getAuthenticatedClient();
    if (!oauth) throw new Error('Not authenticated');
    const win = BrowserWindow.fromId(windowId);
    if (!win) throw new Error('Invalid window');
    if (!syncer) throw new Error('No sync in progress');
    
    // Determine which images still need to be synced
    const unsyncedPaths = await getUnsyncedPaths(imagePaths);
    const failedPaths = await getFailedPaths();
    const toSync = [...new Set([...unsyncedPaths, ...failedPaths])];

    // Filter out images that have already been completed in the current session
    const remainingToSync = toSync.filter(p => !syncer?.getProgress().errors.some(e => e.path === p) && !syncer?.getProgress().completedPaths?.has(p)); // Assuming completedPaths exists or can be derived

    return syncer.start(remainingToSync, win);
  });

  ipcMain.handle('get-sync-progress', () => syncer?.getProgress() ?? { total: 0, completed: 0, current: '', status: 'idle', errors: [] });
}
