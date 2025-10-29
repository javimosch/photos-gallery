export interface Config {
  sourceFolders: string[];
  targetFolder: string;
  maxImages: number;
}

export interface ElectronAPI {
  selectFolders: () => Promise<string[]>;
  selectTargetFolder: () => Promise<string>;
  scanImages: (sourceFolders: string[]) => Promise<ImageData[]>;
  createAlbum: (targetFolder: string, albumName: string, imagePaths: string[]) => Promise<{
    success: boolean;
    path?: string;
    error?: string;
  }>;
  scanAlbums: (targetFolder: string) => Promise<AlbumData[]>;
  scanAlbumImages: (albumPath: string) => Promise<ImageData[]>;
  deleteAlbumImage: (imagePath: string) => Promise<{ success: boolean; error?: string }>;
  loadConfig: () => Promise<Config | null>;
  saveConfig: (config: Config) => Promise<{ success: boolean; error?: string }>;
  toggleStarred: (imagePath: string) => Promise<void>;
  getStarredImages: () => Promise<string[]>;
  saveStarredData: (starredPaths: string[]) => Promise<void>;
  startGoogleAuth(): Promise<void>;
  checkGoogleAuth(): Promise<boolean>;
  logoutGoogleAuth(): Promise<void>;
  startGoogleSync(imagePaths: string[]): Promise<void>;
  pauseGoogleSync(): void;
  resumeGoogleSync(imagePaths: string[]): Promise<void>;
  getSyncProgress(): Promise<import('../main/google-photos-sync').SyncProgress>;
  onSyncProgressUpdate(callback: (progress: import('../main/google-photos-sync').SyncProgress) => void): void;
  clearSyncHistory(): Promise<void>;
}

export interface ImageData {
  path: string;
  name: string;
  date: Date;
  size: number;
}

export interface AlbumData {
  name: string;
  path: string;
  imageCount: number;
}

declare global {
  interface Window {
    electron: ElectronAPI;
  }
}
