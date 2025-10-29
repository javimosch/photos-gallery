import React, { useEffect, useState } from 'react';
import { SyncProgress } from '../../../main/google-photos-sync';
import './GoogleSyncProgress.css';

interface GoogleSyncProgressProps {
  onClose: () => void;
  starredPaths: Set<string>;
}

export const GoogleSyncProgress: React.FC<GoogleSyncProgressProps> = ({ onClose, starredPaths }) => {
  const [progress, setProgress] = useState<SyncProgress>({
    total: 0,
    completed: 0,
    current: '',
    status: 'idle',
    errors: [],
  });

  useEffect(() => {
    const handler = (_: any, p: SyncProgress) => setProgress(p);
    window.electron.onSyncProgressUpdate(handler);
    return () => {
      // removeListener not exposed; ok for POC
    };
  }, []);

  const start = () => window.electron.startGoogleSync(Array.from(starredPaths));
  const pause = () => window.electron.pauseGoogleSync();
  const resume = () => window.electron.resumeGoogleSync(Array.from(starredPaths));

  const percent = progress.total ? Math.round((progress.completed / progress.total) * 100) : 0;
  const isWorking = progress.status === 'syncing';
  const isPaused = progress.status === 'paused';
  const isDone = progress.status === 'idle' && progress.total > 0 && progress.errors.length === 0;

  return (
    <div className="sync-progress-overlay">
      <div className="sync-progress-card">
        <div className="sync-header">
          <h3>Sync to Google Photos</h3>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        {progress.total === 0 && (
          <div className="sync-idle">
            <p>{starredPaths.size} starred photo{starredPaths.size === 1 ? '' : 's'} ready to sync.</p>
            <button className="primary" onClick={start}>Start Sync</button>
          </div>
        )}

        {progress.total > 0 && (
          <>
            <div className="sync-bar">
              <div className="sync-bar-fill" style={{ width: `${percent}%` }} />
            </div>
            <div className="sync-stats">
              <span>{progress.completed} / {progress.total}</span>
              <span>{percent}%</span>
            </div>
            <div className="sync-current" title={progress.current}>{progress.current}</div>

            <div className="sync-controls">
              {isWorking && (
                <button onClick={pause}>Pause</button>
              )}
              {isPaused && (
                <button onClick={resume}>Resume</button>
              )}
              {isDone && (
                <button className="primary" onClick={onClose}>Done</button>
              )}
            </div>

            {progress.errors.length > 0 && (
              <details className="sync-errors">
                <summary>{progress.errors.length} error{progress.errors.length === 1 ? '' : 's'}</summary>
                <ul>
                  {progress.errors.map((e, i) => (
                    <li key={i}><strong>{e.path.split('/').pop()}</strong>: {e.error}</li>
                  ))}
                </ul>
              </details>
            )}
          </>
        )}
      </div>
    </div>
  );
};
