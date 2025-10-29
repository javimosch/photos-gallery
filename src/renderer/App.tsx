import { useState, useEffect } from 'react';
import Configuration from './components/Configuration';
import Gallery from './components/Gallery';
import Albums from './components/Albums';
import StarredView from './components/StarredView';
import { ImageData, Config } from './types';
import './App.css';

type Tab = 'configuration' | 'gallery' | 'albums' | 'starred';

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('configuration');
  const [sourceFolders, setSourceFolders] = useState<string[]>([]);
  const [targetFolder, setTargetFolder] = useState<string>('');
  const [images, setImages] = useState<ImageData[]>([]);
  const [loading, setLoading] = useState(false);
  const [maxImages, setMaxImages] = useState<number>(200);
  const [configLoaded, setConfigLoaded] = useState(false);

  // Gallery state that persists across tab switches
  const [gallerySelectedImages, setGallerySelectedImages] = useState<Set<string>>(new Set());
  const [gallerySelectionBasket, setGallerySelectionBasket] = useState<ImageData[]>([]);
  const [gallerySelectionMode, setGallerySelectionMode] = useState(false);

  // Albums state that persists across tab switches
  const [albumsSelectedImages, setAlbumsSelectedImages] = useState<Set<string>>(new Set());

  // Starred photos state
  const [starredPaths, setStarredPaths] = useState<Set<string>>(new Set());
  const [starredSelectedImages, setStarredSelectedImages] = useState<Set<string>>(new Set());

  // Load config on mount
  useEffect(() => {
    loadConfig();
    loadStarredImages();
  }, []);

  const loadConfig = async () => {
    try {
      const config = await window.electron.loadConfig();
      if (config) {
        setSourceFolders(config.sourceFolders);
        setTargetFolder(config.targetFolder);
        setMaxImages(config.maxImages);
      }
    } catch (error) {
      console.error('Failed to load config:', error);
    } finally {
      setConfigLoaded(true);
    }
  };

  const loadStarredImages = async () => {
    try {
      const starred = await window.electron.getStarredImages();
      setStarredPaths(new Set(starred));
    } catch (error) {
      console.error('Failed to load starred images:', error);
    }
  };

  const toggleStarred = async (imagePath: string) => {
    try {
      await window.electron.toggleStarred(imagePath);
      setStarredPaths(prev => {
        const next = new Set(prev);
        if (next.has(imagePath)) {
          next.delete(imagePath);
        } else {
          next.add(imagePath);
        }
        return next;
      });
    } catch (error) {
      console.error('Failed to toggle starred:', error);
    }
  };

  // Save config whenever it changes
  useEffect(() => {
    if (configLoaded) {
      const saveConfig = async () => {
        try {
          await window.electron.saveConfig({
            sourceFolders,
            targetFolder,
            maxImages
          });
        } catch (error) {
          console.error('Failed to save config:', error);
        }
      };
      saveConfig();
    }
  }, [sourceFolders, targetFolder, maxImages, configLoaded]);

  // Keyboard shortcuts for tab switching
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) {
        if (e.key === '!' || e.key === '1') { // Shift+1
          e.preventDefault();
          setActiveTab('configuration');
        } else if (e.key === '@' || e.key === '2') { // Shift+2
          e.preventDefault();
          if (sourceFolders.length > 0 && targetFolder) {
            setActiveTab('gallery');
          }
        } else if (e.key === '#' || e.key === '3') { // Shift+3
          e.preventDefault();
          if (targetFolder) {
            setActiveTab('albums');
          }
        } else if (e.key === '$' || e.key === '4') { // Shift+4
          e.preventDefault();
          setActiveTab('starred');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sourceFolders, targetFolder]);

  useEffect(() => {
    if (configLoaded && sourceFolders.length > 0 && targetFolder) {
      loadImages();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [configLoaded, sourceFolders, targetFolder]);

  const loadImages = async () => {
    setLoading(true);
    try {
      const scannedImages = await window.electron.scanImages(sourceFolders);
      setImages(scannedImages.map(img => ({
        ...img,
        date: new Date(img.date)
      })));
    } catch (error) {
      console.error('Failed to load images:', error);
    } finally {
      setLoading(false);
    }
  };

  const canViewGallery = sourceFolders.length > 0 && targetFolder;

  return (
    <div className="app">
      <div className="tabs">
        <button
          className={`tab ${activeTab === 'configuration' ? 'active' : ''}`}
          onClick={() => setActiveTab('configuration')}
          title="Shift+1"
        >
          Configuration <span className="shortcut">⇧1</span>
        </button>
        <button
          className={`tab ${activeTab === 'gallery' ? 'active' : ''} ${!canViewGallery ? 'disabled' : ''}`}
          onClick={() => canViewGallery && setActiveTab('gallery')}
          disabled={!canViewGallery}
          title="Shift+2"
        >
          Gallery <span className="shortcut">⇧2</span>
        </button>
        <button
          className={`tab ${activeTab === 'albums' ? 'active' : ''} ${!targetFolder ? 'disabled' : ''}`}
          onClick={() => targetFolder && setActiveTab('albums')}
          disabled={!targetFolder}
          title="Shift+3"
        >
          Albums <span className="shortcut">⇧3</span>
        </button>
        <button
          className={`tab ${activeTab === 'starred' ? 'active' : ''}`}
          onClick={() => setActiveTab('starred')}
          title="Shift+4"
        >
          Starred <span className="shortcut">⇧4</span>
        </button>
      </div>

      <div className="tab-content">
        {activeTab === 'configuration' ? (
          <Configuration
            sourceFolders={sourceFolders}
            setSourceFolders={setSourceFolders}
            targetFolder={targetFolder}
            setTargetFolder={setTargetFolder}
            maxImages={maxImages}
            setMaxImages={setMaxImages}
            onSwitchToGallery={() => setActiveTab('gallery')}
          />
        ) : activeTab === 'gallery' ? (
          <Gallery
            images={images}
            targetFolder={targetFolder}
            loading={loading}
            onRefresh={loadImages}
            maxImages={maxImages}
            selectedImages={gallerySelectedImages}
            setSelectedImages={setGallerySelectedImages}
            selectionBasket={gallerySelectionBasket}
            setSelectionBasket={setGallerySelectionBasket}
            selectionMode={gallerySelectionMode}
            setSelectionMode={setGallerySelectionMode}
            starredPaths={starredPaths}
            onToggleStar={toggleStarred}
          />
        ) : activeTab === 'starred' ? (
          <StarredView
            images={images}
            starredPaths={starredPaths}
            selectedImages={starredSelectedImages}
            setSelectedImages={setStarredSelectedImages}
            onToggleStar={toggleStarred}
          />
        ) : (
          <Albums
            targetFolder={targetFolder}
            selectedImages={albumsSelectedImages}
            setSelectedImages={setAlbumsSelectedImages}
            starredPaths={starredPaths}
            onToggleStar={toggleStarred}
          />
        )}
      </div>
    </div>
  );
}

export default App;