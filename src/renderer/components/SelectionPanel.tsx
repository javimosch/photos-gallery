import { useState, useEffect } from 'react';
import { ImageData, AlbumData } from '../types';
import './SelectionPanel.css';

interface SelectionPanelProps {
  images: ImageData[];
  targetFolder: string;
  onRemove: (index: number) => void;
  onClear: () => void;
  onClose: () => void;
}

function SelectionPanel({ images, targetFolder, onRemove, onClear, onClose }: SelectionPanelProps) {
  const [albumName, setAlbumName] = useState('');
  const [creating, setCreating] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [existingAlbums, setExistingAlbums] = useState<AlbumData[]>([]);
  const [selectedExistingAlbum, setSelectedExistingAlbum] = useState<string>('');
  const [useExisting, setUseExisting] = useState(false);

  useEffect(() => {
    loadExistingAlbums();
  }, [targetFolder]);

  const loadExistingAlbums = async () => {
    try {
      const albums = await window.electron.scanAlbums(targetFolder);
      setExistingAlbums(albums);
    } catch (error) {
      console.error('Failed to load albums:', error);
    }
  };

  const sanitizeAlbumName = (name: string) => name.replace(/[<>:"/\\|?*]/g, '-').trim();

  const handleCreateAlbum = async () => {
    let finalAlbumName: string;
    
    if (useExisting) {
      if (!selectedExistingAlbum) {
        setMessage({ type: 'error', text: 'Please select an album' });
        return;
      }
      finalAlbumName = selectedExistingAlbum;
    } else {
      const sanitized = sanitizeAlbumName(albumName);
      if (!sanitized) {
        setMessage({ type: 'error', text: 'Please enter a valid album name' });
        return;
      }
      finalAlbumName = sanitized;
    }

    if (images.length === 0) {
      setMessage({ type: 'error', text: 'No images in selection' });
      return;
    }

    setCreating(true);
    setMessage(null);

    try {
      const result = await window.electron.createAlbum(
        targetFolder,
        finalAlbumName,
        images.map(img => img.path)
      );

      if (result.success) {
        setMessage({ 
          type: 'success', 
          text: useExisting 
            ? `Added ${images.length} images to "${finalAlbumName}"!`
            : `Album "${finalAlbumName}" created with ${images.length} images!`
        });
        setAlbumName('');
        setSelectedExistingAlbum('');
        onClear();
        loadExistingAlbums();
        
        setTimeout(() => {
          setMessage(null);
        }, 3000);
      } else {
        setMessage({ type: 'error', text: `Failed: ${result.error}` });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to create album' });
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="selection-panel">
      <div className="panel-header">
        <h3>Selection Basket</h3>
        <button className="close-btn" onClick={onClose} title="Close selection mode">
          ×
        </button>
      </div>

      <div className="album-form">
        <div className="album-mode-toggle">
          <button
            className={`mode-btn ${!useExisting ? 'active' : ''}`}
            onClick={() => setUseExisting(false)}
          >
            New Album
          </button>
          <button
            className={`mode-btn ${useExisting ? 'active' : ''}`}
            onClick={() => setUseExisting(true)}
            disabled={existingAlbums.length === 0}
          >
            Add to Existing
          </button>
        </div>

        {useExisting ? (
          <>
            <label htmlFor="existing-album">Select Album</label>
            <select
              id="existing-album"
              value={selectedExistingAlbum}
              onChange={(e) => setSelectedExistingAlbum(e.target.value)}
              disabled={creating}
            >
              <option value="">Choose an album...</option>
              {existingAlbums.map((album) => (
                <option key={album.path} value={album.name}>
                  {album.name} ({album.imageCount} images)
                </option>
              ))}
            </select>
          </>
        ) : (
          <>
            <label htmlFor="album-name">Album Name</label>
            <input
              id="album-name"
              type="text"
              value={albumName}
              onChange={(e) => setAlbumName(e.target.value)}
              placeholder="Enter album name..."
              disabled={creating}
            />
          </>
        )}
        
        <div className="form-actions">
          <button
            className="create-btn"
            onClick={handleCreateAlbum}
            disabled={creating || (useExisting ? !selectedExistingAlbum : !albumName.trim()) || images.length === 0}
          >
            {creating ? (useExisting ? 'Adding...' : 'Creating...') : (useExisting ? `Add to Album (${images.length})` : `Create Album (${images.length})`)}
          </button>
          
          {images.length > 0 && (
            <button className="clear-btn" onClick={onClear} disabled={creating}>
              Clear All
            </button>
          )}
        </div>

        {message && (
          <div className={`message ${message.type}`}>
            {message.text}
          </div>
        )}
      </div>

      <div className="selected-images">
        {images.length === 0 ? (
          <div className="empty-state">
            <p>No images in selection</p>
            <p className="hint">Click images in the gallery and use "Add to Selection"</p>
          </div>
        ) : (
          images.map((image, index) => (
            <div key={`${image.path}-${index}`} className="selected-image">
              <img src={`local-image://${encodeURIComponent(image.path)}`} alt={image.name} />
              <button
                className="remove-img-btn"
                onClick={() => onRemove(index)}
                title="Remove from selection"
              >
                ×
              </button>
              <div className="img-info">
                <span className="img-name" title={image.name}>{image.name}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default SelectionPanel;