import { OAuth2Client } from 'google-auth-library';
import Store from 'electron-store';
import { app, shell, ipcMain, BrowserWindow } from 'electron';
import path from 'path';
import { randomBytes } from 'crypto';

const SCOPES = ['https://www.googleapis.com/auth/photoslibrary'];

const store = new Store<{ tokens?: unknown }>({
  name: 'google-auth',
  cwd: path.join(app.getPath('userData'), 'secure'),
  encryptionKey: randomBytes(32).toString('hex'), // simple in-app encryption
});

let oauth2Client: OAuth2Client | null = null;

function getClient(): OAuth2Client {
  if (!oauth2Client) {
    oauth2Client = new OAuth2Client(
      process.env.GOOGLE_CLIENT_ID!,
      process.env.GOOGLE_CLIENT_SECRET!,
      'urn:ietf:wg:oauth:2.0:oob', // loop-back for desktop
    );
    const tk = store.get('tokens');
    if (tk) oauth2Client.setCredentials(tk as any);
  }
  return oauth2Client;
}

export async function startGoogleAuth(parent: BrowserWindow): Promise<void> {
  const client = getClient();
  const url = client.generateAuthUrl({ access_type: 'offline', scope: SCOPES });
  await shell.openExternal(url);
}

export async function completeGoogleAuth(code: string): Promise<boolean> {
  const client = getClient();
  const { tokens } = await client.getToken(code);
  client.setCredentials(tokens);
  store.set('tokens', tokens);
  return true;
}

export function getAuthStatus(): boolean {
  const client = getClient();
  return client.credentials.access_token !== undefined;
}

export function logoutGoogleAuth(): void {
  store.delete('tokens');
  oauth2Client = null;
}

export function getAuthenticatedClient(): OAuth2Client | null {
  return getAuthStatus() ? getClient() : null;
}

// IPC glue
export function registerGoogleAuthHandlers(): void {
  ipcMain.handle('google-auth-start', (_, parentId: number) => {
    const win = BrowserWindow.fromId(parentId);
    if (win) return startGoogleAuth(win);
  });
  ipcMain.handle('google-auth-check', () => getAuthStatus());
  ipcMain.handle('google-auth-logout', () => logoutGoogleAuth());
}
