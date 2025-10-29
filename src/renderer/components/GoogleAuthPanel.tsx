import React, { useEffect, useState } from 'react';
import './GoogleAuthPanel.css';

export const GoogleAuthPanel: React.FC = () => {
  const [authed, setAuthed] = useState(false);

  useEffect(() => {
    window.electron.checkGoogleAuth().then(setAuthed);
  }, []);

  const connect = async () => {
    await window.electron.startGoogleAuth();
    setAuthed(await window.electron.checkGoogleAuth());
  };

  const logout = async () => {
    await window.electron.logoutGoogleAuth();
    setAuthed(false);
  };

  return (
    <div className="google-auth-panel">
      {authed ? (
        <>
          <span className="status connected">Google Photos connected</span>
          <button onClick={logout}>Disconnect</button>
        </>
      ) : (
        <>
          <span className="status">Not connected</span>
          <button onClick={connect}>Connect Google Photos</button>
        </>
      )}
    </div>
  );
};
