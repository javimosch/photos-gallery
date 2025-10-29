import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { AlbumData, ImageData } from '../types';
import VirtualImageGrid from './VirtualImageGrid';
import './Albums.css';

interface AlbumsProps {
  targetFolder: string;
  selectedImages: Set<string>;
  setSelectedImages: (images: Set<string>) => void;
  starredPaths: Set<string>;
  onToggleStar: (imagePath: string) => void;
}

function Albums({ targetFolder, selectedImages, setSelectedImages, starredPaths, onToggleStar }: AlbumsProps) {
  const [albums, setAlbums] = useState<AlbumData[]>([]);
  const [selectedAlbum, setSelectedAlbum] = useState<AlbumData | null>(null);
  const [albumImages, setAlbumImages] = useState<ImageData[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [fullscreenImage, setFullscreenImage] = useState<number | null>(null);
  const [maxImages, setMaxImages] = useState<number>(500);
  const [showAll, setShowAll] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  const displayedImages = useMemo(() => {
    return showAll ? albumImages : albumImages.slice(0, maxImages);
  }, [albumImages, maxImages, showAll]);

  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.offsetWidth,
          height: containerRef.current.offsetHeight
        });
      }
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, [selectedAlbum]);

  useEffect(() => {
    loadAlbums();
  }, [targetFolder]);

  const loadAlbums = async () => {
    setLoading(true);
    try {
      const scannedAlbums = await window.electron.scanAlbums(targetFolder);
      setAlbums(scannedAlbums);
    } catch (error) {
      console.error('Failed to load albums:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadAlbumImages = async (album: AlbumData) => {
    setSelectedAlbum(album);
    setLoading(true);
    try {
      const images = await window.electron.scanAlbumImages(album.path);
      setAlbumImages(images.map(img => ({
        ...img,
        date: new Date(img.date)
      })));
    } catch (error) {
      console.error('Failed to load album images:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteImage = async (imagePath: string, imageName: string) => {
    if (!confirm(`Delete "${imageName}" from this album?`)) {
      return;
    }

    try {
      const result = await window.electron.deleteAlbumImage(imagePath);
      if (result.success) {
        setAlbumImages(albumImages.filter(img => img.path !== imagePath));
        setMessage({ type: 'success', text: 'Image deleted successfully' });
        setTimeout(() => setMessage(null), 3000);
        
        // Refresh albums to update count
        loadAlbums();
      } else {
        setMessage({ type: 'error', text: `Failed: ${result.error}` });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to delete image' });
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedImages.size === 0) return;
    
    if (!confirm(`Delete ${selectedImages.size} images from this album?`)) {
      return;
    }

    const imagesToDelete = albumImages.filter(img => selectedImages.has(img.path));
    let successCount = 0;

    for (const image of imagesToDelete) {
      try {
        const result = await window.electron.deleteAlbumImage(image.path);
        if (result.success) {
          successCount++;
        }
      } catch (error) {
        console.error(`Failed to delete ${image.name}:`, error);
      }
    }

    setAlbumImages(albumImages.filter(img => !selectedImages.has(img.path)));
    setSelectedImages(new Set());
    setMessage({ type: 'success', text: `Deleted ${successCount} images` });
    setTimeout(() => setMessage(null), 3000);
    loadAlbums();
  };

  const handleImageClick = useCallback((image: ImageData) => {
    setSelectedImages(prev => {
      const newSelected = new Set(prev);
      if (newSelected.has(image.path)) {
        newSelected.delete(image.path);
      } else {
        newSelected.add(image.path);
      }
      return newSelected;
    });
  }, []);

  const handleImageDoubleClick = (index: number) => {
    setFullscreenImage(index);
  };

  const handleBack = () => {
    setSelectedAlbum(null);
    setAlbumImages([]);
    // Don't clear selectedImages - let it persist across tab switches
    loadAlbums();
  };

  useEffect(() => {
    if (fullscreenImage === null) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFullscreenImage(null);
      } else if (e.key === 'ArrowLeft') {
        setFullscreenImage(prev => prev === null ? null : Math.max(0, prev - 1));
      } else if (e.key === 'ArrowRight') {
        setFullscreenImage(prev => prev === null ? null : Math.min(albumImages.length - 1, prev + 1));
      } else if (e.key === ' ') {
        e.preventDefault();
        if (fullscreenImage !== null) {
          handleImageClick(albumImages[fullscreenImage]);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [fullscreenImage, albumImages, handleImageClick]);

  if (loading && albums.length === 0) {
    return (
      <div className="albums loading">
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>Loading albums...</p>
        </div>
      </div>
    );
  }

  if (!selectedAlbum) {
    return (
      <div className="albums">
        <div className="albums-header">
          <h2>Your Albums</h2>
          <button className="refresh-btn" onClick={loadAlbums}>
            ↻ Refresh
          </button>
        </div>

        {albums.length === 0 ? (
          <div className="empty-state">
            <p>No albums yet</p>
            <p className="hint">Create albums from the Gallery tab</p>
          </div>
        ) : (
          <div className="albums-grid">
            {albums.map((album) => (
              <div
                key={album.path}
                className="album-card"
                onClick={() => loadAlbumImages(album)}
              >
                <div className="album-icon">📁</div>
                <h3>{album.name}</h3>
                <p>{album.imageCount} {album.imageCount === 1 ? 'image' : 'images'}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="albums album-view">
      <div className="album-header">
        <button className="back-btn" onClick={handleBack}>
          ← Back to Albums
        </button>
        <h2>{selectedAlbum.name}</h2>
        <div className="album-actions">
          <span className="image-count">
            {albumImages.length} {albumImages.length === 1 ? 'image' : 'images'}
            {!showAll && albumImages.length > maxImages && (
              <span className="limit-warning"> (showing {maxImages})</span>
            )}
          </span>
          {selectedImages.size > 0 && (
            <>
              <span className="selected-count">
                {selectedImages.size} selected
              </span>
              <button className="delete-selected-btn" onClick={handleDeleteSelected}>
                Delete Selected
              </button>
              <button 
                className="clear-selection-btn" 
                onClick={() => setSelectedImages(new Set())}
                title="Clear selection"
              >
                Clear
              </button>
            </>
          )}
          {!showAll && albumImages.length > maxImages && (
            <button className="show-all-btn" onClick={() => setShowAll(true)}>
              Show All ({albumImages.length})
            </button>
          )}
          {showAll && albumImages.length > maxImages && (
            <button className="show-less-btn" onClick={() => setShowAll(false)}>
              Show Less
            </button>
          )}
        </div>
      </div>

      {message && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      {albumImages.length === 0 ? (
        <div className="empty-state">
          <p>No images in this album</p>
        </div>
      ) : (
        <div className="album-images-grid" ref={containerRef}>
          {dimensions.width > 0 && dimensions.height > 0 ? (
            <VirtualImageGrid
              images={displayedImages}
              selectedImages={selectedImages}
              onImageClick={handleImageClick}
              onImageDoubleClick={handleImageDoubleClick}
              containerWidth={dimensions.width}
              containerHeight={dimensions.height}
              starredPaths={starredPaths}
              onToggleStar={onToggleStar}
            />
          ) : (
            <div className="loading-dimensions">Loading...</div>
          )}
        </div>
      )}

      {fullscreenImage !== null && (
        <div className="fullscreen-viewer" onClick={() => setFullscreenImage(null)}>
          <button className="fullscreen-close" onClick={() => setFullscreenImage(null)}>
            × ESC
          </button>
          <button
            className="fullscreen-nav fullscreen-prev"
            onClick={(e) => {
              e.stopPropagation();
              setFullscreenImage(Math.max(0, fullscreenImage - 1));
            }}
            disabled={fullscreenImage === 0}
          >
            ‹
          </button>
          <img
            src={`local-image://${encodeURIComponent(albumImages[fullscreenImage].path)}`}
            alt={albumImages[fullscreenImage].name}
            onClick={(e) => e.stopPropagation()}
          />
          <button
            className="fullscreen-nav fullscreen-next"
            onClick={(e) => {
              e.stopPropagation();
              setFullscreenImage(Math.min(albumImages.length - 1, fullscreenImage + 1));
            }}
            disabled={fullscreenImage === albumImages.length - 1}
          >
            ›
          </button>
          <div className="fullscreen-info">
            <span>{albumImages[fullscreenImage].name}</span>
            <span>{fullscreenImage + 1} / {albumImages.length}</span>
            <span className={selectedImages.has(albumImages[fullscreenImage].path) ? 'selected-badge' : ''}>
              {selectedImages.has(albumImages[fullscreenImage].path) ? '✓ Selected' : 'Press SPACE to select'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export default Albums;