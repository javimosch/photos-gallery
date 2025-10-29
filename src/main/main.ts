import { app, BrowserWindow, ipcMain, dialog, protocol } from 'electron';
import * as path from 'path';
import * as fs from 'fs/promises';
import * as os from 'os';
import { registerGoogleAuthHandlers } from './google-auth';
import { registerGooglePhotosSyncHandlers } from './google-photos-sync';
import { clearSyncHistory } from './sync-state';

let mainWindow: BrowserWindow | null = null;

const CONFIG_DIR = path.join(os.homedir(), '.photo-gallery');
const CONFIG_FILE = path.join(CONFIG_DIR, 'db.json');
const STARRED_FILE = path.join(CONFIG_DIR, 'starred.json');

interface Config {
  sourceFolders: string[];
  targetFolder: string;
  maxImages: number;
}

async function ensureConfigDir() {
  try {
    await fs.mkdir(CONFIG_DIR, { recursive: true });
  } catch (error) {
    console.error('Error creating config directory:', error);
  }
}

async function loadConfig(): Promise<Config | null> {
  try {
    const data = await fs.readFile(CONFIG_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    return null;
  }
}

async function saveConfig(config: Config): Promise<void> {
  try {
    await ensureConfigDir();
    await fs.writeFile(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf-8');
  } catch (error) {
    console.error('Error saving config:', error);
    throw error;
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  if (process.env.NODE_ENV === 'development' || !app.isPackaged) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }
}

app.whenReady().then(() => {
  // Register file protocol for local images with caching
  protocol.registerFileProtocol('local-image', (request, callback) => {
    const url = request.url.replace('local-image://', '');
    try {
      return callback({
        path: decodeURIComponent(url),
        headers: {
          'Cache-Control': 'public, max-age=31536000, immutable'
        }
      });
    } catch (error) {
      console.error(error);
    }
  });

  createWindow();
  registerGoogleAuthHandlers();
  registerGooglePhotosSyncHandlers();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// IPC Handlers
ipcMain.handle('select-folders', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openDirectory', 'multiSelections']
  });
  return result.filePaths;
});

ipcMain.handle('select-target-folder', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openDirectory']
  });
  return result.filePaths[0];
});

ipcMain.handle('scan-images', async (_, sourceFolders: string[]) => {
  const images: Array<{
    path: string;
    name: string;
    date: Date;
    size: number;
  }> = [];

  const validExtensions = ['.jpg', '.jpeg', '.png', '.JPG', '.JPEG', '.PNG'];

  async function scanDirectory(dirPath: string) {
    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name);
        
        if (entry.isDirectory()) {
          await scanDirectory(fullPath);
        } else if (entry.isFile()) {
          const ext = path.extname(entry.name);
          if (validExtensions.includes(ext)) {
            const stats = await fs.stat(fullPath);
            images.push({
              path: fullPath,
              name: entry.name,
              date: stats.mtime,
              size: stats.size
            });
          }
        }
      }
    } catch (error) {
      console.error(`Error scanning ${dirPath}:`, error);
    }
  }

  for (const folder of sourceFolders) {
    await scanDirectory(folder);
  }

  // Sort by date descending
  images.sort((a, b) => b.date.getTime() - a.date.getTime());

  return images;
});

ipcMain.handle('create-album', async (_, targetFolder: string, albumName: string, imagePaths: string[]) => {
  try {
    const albumPath = path.join(targetFolder, albumName);
    await fs.mkdir(albumPath, { recursive: true });

    for (const imagePath of imagePaths) {
      const fileName = path.basename(imagePath);
      const destPath = path.join(albumPath, fileName);
      await fs.copyFile(imagePath, destPath);
    }

    return { success: true, path: albumPath };
  } catch (error) {
    return { success: false, error: String(error) };
  }
});

ipcMain.handle('scan-albums', async (_, targetFolder: string) => {
  try {
    const entries = await fs.readdir(targetFolder, { withFileTypes: true });
    const albums: Array<{ name: string; path: string; imageCount: number }> = [];

    for (const entry of entries) {
      if (entry.isDirectory()) {
        const albumPath = path.join(targetFolder, entry.name);
        const files = await fs.readdir(albumPath);
        const validExtensions = ['.jpg', '.jpeg', '.png', '.JPG', '.JPEG', '.PNG'];
        const imageCount = files.filter(f => validExtensions.some(ext => f.endsWith(ext))).length;
        
        if (imageCount > 0) {
          albums.push({
            name: entry.name,
            path: albumPath,
            imageCount
          });
        }
      }
    }

    return albums;
  } catch (error) {
    console.error('Error scanning albums:', error);
    return [];
  }
});

ipcMain.handle('scan-album-images', async (_, albumPath: string) => {
  try {
    const files = await fs.readdir(albumPath);
    const validExtensions = ['.jpg', '.jpeg', '.png', '.JPG', '.JPEG', '.PNG'];
    const images: Array<{
      path: string;
      name: string;
      date: Date;
      size: number;
    }> = [];

    for (const file of files) {
      const ext = path.extname(file);
      if (validExtensions.includes(ext)) {
        const fullPath = path.join(albumPath, file);
        const stats = await fs.stat(fullPath);
        images.push({
          path: fullPath,
          name: file,
          date: stats.mtime,
          size: stats.size
        });
      }
    }

    images.sort((a, b) => b.date.getTime() - a.date.getTime());
    return images;
  } catch (error) {
    console.error('Error scanning album images:', error);
    return [];
  }
});

ipcMain.handle('delete-album-image', async (_, imagePath: string) => {
  try {
    await fs.unlink(imagePath);
    return { success: true };
  } catch (error) {
    return { success: false, error: String(error) };
  }
});

ipcMain.handle('load-config', async () => {
  return await loadConfig();
});

ipcMain.handle('save-config', async (_, config: Config) => {
  try {
    await saveConfig(config);
    return { success: true };
  } catch (error) {
    return { success: false, error: String(error) };
  }
});

// Starred photos handlers
ipcMain.handle('toggle-starred', async (_, imagePath: string) => {
  try {
    await ensureConfigDir();
    let starredPaths: string[] = [];
    
    try {
      const data = await fs.readFile(STARRED_FILE, 'utf-8');
      starredPaths = JSON.parse(data);
    } catch {
      // File doesn't exist yet
    }
    
    const index = starredPaths.indexOf(imagePath);
    if (index === -1) {
      starredPaths.push(imagePath);
    } else {
      starredPaths.splice(index, 1);
    }
    
    await fs.writeFile(STARRED_FILE, JSON.stringify(starredPaths, null, 2));
  } catch (error) {
    console.error('Error toggling starred:', error);
    throw error;
  }
});

ipcMain.handle('get-starred-images', async () => {
  try {
    const data = await fs.readFile(STARRED_FILE, 'utf-8');
    return JSON.parse(data) as string[];
  } catch {
    return [];
  }
});

ipcMain.handle('save-starred-data', async (_, starredPaths: string[]) => {
  try {
    await ensureConfigDir();
    await fs.writeFile(STARRED_FILE, JSON.stringify(starredPaths, null, 2));
  } catch (error) {
    console.error('Error saving starred data:', error);
    throw error;
  }
});

ipcMain.handle('clear-sync-history', () => clearSyncHistory());
