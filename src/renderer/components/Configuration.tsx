import { useState } from 'react';
import './Configuration.css';
import { GoogleAuthPanel } from './GoogleAuthPanel';
import { clearSyncHistory } from '../../../main/sync-state';

interface ConfigurationProps {
  sourceFolders: string[];
  setSourceFolders: (folders: string[]) => void;
  targetFolder: string;
  setTargetFolder: (folder: string) => void;
  maxImages: number;
  setMaxImages: (max: number) => void;
  onSwitchToGallery: () => void;
}

function Configuration({
  sourceFolders,
  setSourceFolders,
  targetFolder,
  setTargetFolder,
  maxImages,
  setMaxImages,
  onSwitchToGallery
}: ConfigurationProps) {
  const [error, setError] = useState('');

  const handleSelectSourceFolders = async () => {
    try {
      const folders = await window.electron.selectFolders();
      if (folders.length > 0) {
        setSourceFolders([...new Set([...sourceFolders, ...folders])]);
        setError('');
      }
    } catch (err) {
      setError('Failed to select folders');
    }
  };

  const handleSelectTargetFolder = async () => {
    try {
      const folder = await window.electron.selectTargetFolder();
      if (folder) {
        setTargetFolder(folder);
        setError('');
      }
    } catch (err) {
      setError('Failed to select target folder');
    }
  };

  const handleRemoveSourceFolder = (index: number) => {
    setSourceFolders(sourceFolders.filter((_, i) => i !== index));
  };

  const handleClearSyncHistory = async () => {
    if (!confirm('Reset all sync records? starred photos will upload again.')) return;
    await window.electron.clearSyncHistory();
    alert('Sync history cleared.');
  };

  const isValid = sourceFolders.length > 0 && targetFolder;

  return (
    <div className="configuration">
      <div className="config-content">
        <h1>Configuration</h1>
        
        <div className="config-section">
          <h2>Source Folders <span className="required">*</span></h2>
          <p className="description">Select one or more folders containing your photos</p>
          
          <button className="select-btn" onClick={handleSelectSourceFolders}>
            + Add Source Folders
          </button>

          {sourceFolders.length > 0 && (
            <div className="folder-list">
              {sourceFolders.map((folder, index) => (
                <div key={index} className="folder-item">
                  <span className="folder-path" title={folder}>{folder}</span>
                  <button 
                    className="remove-btn"
                    onClick={() => handleRemoveSourceFolder(index)}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="config-section">
          <h2>Target Folder for Albums <span className="required">*</span></h2>
          <p className="description">Albums will be created as subfolders here</p>
          
          <button className="select-btn" onClick={handleSelectTargetFolder}>
            {targetFolder ? 'Change Target Folder' : 'Select Target Folder'}
          </button>

          {targetFolder && (
            <div className="folder-list">
              <div className="folder-item selected">
                <span className="folder-path" title={targetFolder}>{targetFolder}</span>
              </div>
            </div>
          )}
        </div>

        <div className="config-section">
          <h2>Display Settings</h2>
          <p className="description">Maximum images to display at once (for performance)</p>
          
          <div className="max-images-control">
            <input
              type="number"
              value={maxImages}
              onChange={(e) => setMaxImages(Math.max(50, Math.min(1000, parseInt(e.target.value) || 200)))}
              min="50"
              max="1000"
              step="50"
            />
            <span className="hint">Recommended: 200-500</span>
          </div>
        </div>

        <div className="config-section">
          <h2>Google Photos</h2>
          <GoogleAuthPanel />
          <button className="danger-btn" onClick={handleClearSyncHistory}>Clear Sync History</button>
        </div>

        {error && <div className="error-message">{error}</div>}

        {isValid && (
          <button className="view-gallery-btn" onClick={onSwitchToGallery}>
            View Gallery →
          </button>
        )}
      </div>
    </div>
  );
}

export default Configuration;
