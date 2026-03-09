import React, { useState, useRef, useEffect } from 'react';

export default function Header({ modelInfo, onUpload, onOpenPartsLibrary, sidebarOpen, onToggleSidebar, projectName, onBackToWorkspace, userName, onLogout, theme, onToggleTheme, unitSystem, onToggleUnits }) {
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!userMenuOpen) return;
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [userMenuOpen]);

  return (
    <header className="header">
      <div className="header-logo">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 2L2 7l10 5 10-5-10-5z" />
          <path d="M2 17l10 5 10-5" />
          <path d="M2 12l10 5 10-5" />
        </svg>
        <span>Ventio CAD</span>
      </div>
      <div className="header-divider" />
      {onBackToWorkspace && (
        <button className="btn btn-sm" onClick={onBackToWorkspace} title="Back to workspace">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="15 18 9 12 15 6" />
          </svg>
          Projects
        </button>
      )}
      {projectName && (
        <>
          <div className="header-divider" />
          <span className="header-filename" style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
            {projectName}
          </span>
        </>
      )}
      {modelInfo && (
        <>
          <span style={{ color: 'var(--text-muted)' }}>/</span>
          <span className="header-filename">
            {modelInfo.filename || 'Untitled Model'}
          </span>
        </>
      )}
      <div className="header-actions">
        <button className="btn btn-sm" onClick={onOpenPartsLibrary} title="Parts Library">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="7" height="7" />
            <rect x="14" y="3" width="7" height="7" />
            <rect x="3" y="14" width="7" height="7" />
            <line x1="17.5" y1="14" x2="17.5" y2="21" />
            <line x1="14" y1="17.5" x2="21" y2="17.5" />
          </svg>
          Parts
        </button>
        <button className="btn btn-primary btn-sm" onClick={onUpload}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
          Open File
        </button>
        <button
          className="btn btn-sm btn-icon"
          onClick={onToggleSidebar}
          title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <line x1="15" y1="3" x2="15" y2="21" />
          </svg>
        </button>
        {userName && (
          <>
            <div className="header-divider" />
            <div className="user-menu-container" ref={menuRef}>
              <button
                className="user-menu-trigger"
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                title="User settings"
              >
                <div className="user-avatar" style={{ width: 24, height: 24, fontSize: 11 }}>
                  {userName.charAt(0).toUpperCase()}
                </div>
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>
              {userMenuOpen && (
                <div className="user-dropdown">
                  <div className="user-dropdown-header">
                    <div className="user-avatar" style={{ width: 32, height: 32, fontSize: 13 }}>
                      {userName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="user-dropdown-name">{userName}</div>
                      <div className="user-dropdown-role">User</div>
                    </div>
                  </div>
                  <div className="user-dropdown-divider" />
                  <button className="user-dropdown-item" onClick={() => { onToggleTheme(); setUserMenuOpen(false); }}>
                    {theme === 'dark' ? (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="5" />
                        <line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" />
                        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                        <line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" />
                        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                      </svg>
                    ) : (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
                      </svg>
                    )}
                    {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
                  </button>
                  <button className="user-dropdown-item" onClick={() => { onToggleUnits(); setUserMenuOpen(false); }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M2 20h20" />
                      <path d="M2 20V4" />
                      <path d="M6 20v-4" /><path d="M10 20v-8" /><path d="M14 20v-4" /><path d="M18 20v-12" />
                    </svg>
                    {unitSystem === 'metric' ? 'Switch to Imperial' : 'Switch to Metric'}
                  </button>
                  <div className="user-dropdown-divider" />
                  <button className="user-dropdown-item user-dropdown-danger" onClick={() => { onLogout(); setUserMenuOpen(false); }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
                      <polyline points="16 17 21 12 16 7" />
                      <line x1="21" y1="12" x2="9" y2="12" />
                    </svg>
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </header>
  );
}
