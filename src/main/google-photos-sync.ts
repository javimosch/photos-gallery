import { google, photoslibrary_v1 } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';
import * as fs from 'fs/promises';
import * as path from 'path';
import { ipcMain, BrowserWindow } from 'electron';

export interface SyncProgress {
  total: number;
  completed: number;
  current: string;
  status: 'idle' | 'syncing' | 'paused' | 'error';
  errors: Array<{ path: string; error: string }>;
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

    const photos = google.photoslibrary({ version: 'v1', auth: this.oauth });

    for (const img of images) {
      if (this.pauseRequested) {
        this.progress.status = 'paused';
        this.broadcast();
        return;
      }
      this.progress.current = path.basename(img);
      this.broadcast();
      try {
        await this.uploadWithRetry(photos, img);
        this.progress.completed++;
      } catch (e: any) {
        this.progress.errors.push({ path: img, error: e.message });
      }
    }
    this.progress.status = 'idle';
    this.broadcast();
  }

  private async uploadWithRetry(photos: photoslibrary_v1.Photoslibrary, imgPath: string, retries = 3) {
    const media = await fs.readFile(imgPath);
    const filename = path.basename(imgPath);
    for (let i = 0; i < retries; i++) {
      try {
        await photos.mediaItems.upload({
          requestBody: { description: filename },
          media: { mimeType: 'image/jpeg', body: media },
        });
        return;
      } catch (e: any) {
        if (i === retries - 1) throw e;
        await new Promise((r) => setTimeout(r, 2 ** i * 1000)); // exponential back-off
      }
    }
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
    syncer = new GooglePhotosSyncer(oauth);
    return syncer.start(imagePaths, win);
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
    const remaining = imagePaths.slice(syncer.getProgress().completed);
    return syncer.start(remaining, win);
  });

  ipcMain.handle('get-sync-progress', () => syncer?.getProgress() ?? { total: 0, completed: 0, current: '', status: 'idle', errors: [] });
}
