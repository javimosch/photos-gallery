import { contextBridge, ipcRenderer, BrowserWindow } from 'electron';

contextBridge.exposeInMainWorld('electron', {
  selectFolders: () => ipcRenderer.invoke('select-folders'),
  selectTargetFolder: () => ipcRenderer.invoke('select-target-folder'),
  scanImages: (sourceFolders: string[]) => ipcRenderer.invoke('scan-images', sourceFolders),
  createAlbum: (targetFolder: string, albumName: string, imagePaths: string[]) => 
    ipcRenderer.invoke('create-album', targetFolder, albumName, imagePaths),
  scanAlbums: (targetFolder: string) => ipcRenderer.invoke('scan-albums', targetFolder),
  scanAlbumImages: (albumPath: string) => ipcRenderer.invoke('scan-album-images', albumPath),
  deleteAlbumImage: (imagePath: string) => ipcRenderer.invoke('delete-album-image', imagePath),
  loadConfig: () => ipcRenderer.invoke('load-config'),
  saveConfig: (config: { sourceFolders: string[]; targetFolder: string; maxImages: number }) => 
    ipcRenderer.invoke('save-config', config),
  toggleStarred: (imagePath: string) => ipcRenderer.invoke('toggle-starred', imagePath),
  getStarredImages: () => ipcRenderer.invoke('get-starred-images'),
  saveStarredData: (starredPaths: string[]) => ipcRenderer.invoke('save-starred-data', starredPaths),
  startGoogleAuth: () => ipcRenderer.invoke('google-auth-start'),
  checkGoogleAuth: () => ipcRenderer.invoke('google-auth-check'),
  logoutGoogleAuth: () => ipcRenderer.invoke('google-auth-logout'),
  startGoogleSync: (imagePaths: string[]) => ipcRenderer.invoke('start-google-sync', imagePaths, require('@electron/remote').getCurrentWindow().id),
  pauseGoogleSync: () => ipcRenderer.invoke('pause-google-sync'),
  resumeGoogleSync: (imagePaths: string[]) => ipcRenderer.invoke('resume-google-sync', imagePaths, require('@electron/remote').getCurrentWindow().id),
  getSyncProgress: () => ipcRenderer.invoke('get-sync-progress'),
  onSyncProgressUpdate: (callback: (progress: import('../main/google-photos-sync').SyncProgress) => void) =>
    ipcRenderer.on('sync-progress-update', (_, p) => callback(p)),
  clearSyncHistory: () => ipcRenderer.invoke('clear-sync-history'),
});
