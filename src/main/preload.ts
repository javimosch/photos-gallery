import { contextBridge, ipcRenderer } from 'electron';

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
  logoutGoogleAuth: () => ipcRenderer.invoke('google-auth-logout')
});
