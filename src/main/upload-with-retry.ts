import { photoslibrary_v1 } from 'googleapis/build/src/apis/photoslibrary/v1'; // direct import
import * as fs from 'fs/promises';
import * as path from 'path';

const MAX_RETRIES = 3;
const BACKOFF_BASE_MS = 1000;

export async function uploadWithRetry(
  photos: photoslibrary_v1.Photoslibrary, // <-- no google. prefix
  localPath: string,
  onRetry?: (attempt: number, delayMs: number) => void
): Promise<string> {
  const media = await fs.readFile(localPath);
  const filename = path.basename(localPath);

  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      const res = await photos.mediaItems.upload({
        requestBody: { description: filename },
        media: { mimeType: 'image/jpeg', body: media },
      });
      if (!res.data.id) throw new Error('Upload succeeded but no mediaItem id returned');
      return res.data.id;
    } catch (err: any) {
      const isAuth = err.code === 401 || err.code === 403;
      const isQuota = err.code === 429;
      const isNetwork = !err.code || err.code >= 500;

      if (isAuth) throw Object.assign(err, { fatal: true, userMessage: 'Authentication expired. Please reconnect Google Photos.' });
      if (isQuota) throw Object.assign(err, { fatal: true, userMessage: 'Google Photos quota exceeded. Sync paused.' });

      if (attempt === MAX_RETRIES - 1) throw err;

      if (isNetwork) {
        const delay = BACKOFF_BASE_MS * 2 ** attempt;
        onRetry?.(attempt + 1, delay);
        await new Promise(r => setTimeout(r, delay));
      } else {
        // non-recoverable client error – skip file
        throw Object.assign(err, { fatal: true, userMessage: `Upload skipped: ${err.message}` });
      }
    }
  }
  throw new Error('Unreachable');
}
