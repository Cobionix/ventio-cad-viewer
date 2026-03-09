import React, { useState, useCallback } from 'react';
import { partsLibrary } from '../utils/demoModels';

export default function PartsLibrary({ onAddPart, onClose, unitSystem }) {
  const [search, setSearch] = useState('');
  const [expandedCategory, setExpandedCategory] = useState(null);
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [profileLength, setProfileLength] = useState('1.0');

  const isImperial = unitSystem === 'imperial';
  const unitLabel = isImperial ? 'inches' : 'meters';
  const metersToDisplay = (m) => isImperial ? (m * 39.3701).toFixed(2) : String(m);
  const displayToMeters = (v) => isImperial ? parseFloat(v) / 39.3701 : parseFloat(v);

  const filtered = partsLibrary.map((cat) => ({
    ...cat,
    parts: cat.parts.filter(
      (p) =>
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.desc.toLowerCase().includes(search.toLowerCase())
    ),
  })).filter((cat) => cat.parts.length > 0);

  const handleAdd = useCallback(
    (part) => {
      if (part.profile) {
        setSelectedProfile(part);
        setProfileLength(metersToDisplay(1.0));
      } else {
        onAddPart(part.id);
      }
    },
    [onAddPart, isImperial]
  );

  const handleProfileConfirm = useCallback(() => {
    if (!selectedProfile) return;
    const displayVal = parseFloat(profileLength);
    if (isNaN(displayVal) || displayVal <= 0) return;
    const lengthMeters = displayToMeters(profileLength);
    onAddPart(selectedProfile.id, { length: lengthMeters });
    setSelectedProfile(null);
  }, [selectedProfile, profileLength, onAddPart, isImperial]);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="parts-library-modal" onClick={(e) => e.stopPropagation()}>
        <div className="parts-library-header">
          <h2>Parts Library</h2>
          <button className="parts-close-btn" onClick={onClose} title="Close">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="parts-search">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            placeholder="Search parts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoFocus
          />
        </div>

        <div className="parts-categories">
          {filtered.map((cat) => {
            const isExpanded = expandedCategory === cat.category || search.length > 0;
            return (
              <div key={cat.category} className="parts-category">
                <button
                  className="parts-category-header"
                  onClick={() => setExpandedCategory(isExpanded && !search ? null : cat.category)}
                >
                  <span className="parts-category-icon">{cat.icon}</span>
                  <span className="parts-category-name">{cat.category}</span>
                  <span className="parts-category-count">{cat.parts.length}</span>
                  <svg
                    className={`parts-chevron ${isExpanded ? 'expanded' : ''}`}
                    width="12" height="12" viewBox="0 0 24 24"
                    fill="none" stroke="currentColor" strokeWidth="2"
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </button>
                {isExpanded && (
                  <div className="parts-list">
                    {cat.parts.map((part) => (
                      <div key={part.id} className="parts-item">
                        <div className="parts-item-info">
                          <div className="parts-item-name">
                            {part.name}
                            {part.profile && <span className="parts-profile-badge">Profile</span>}
                          </div>
                          <div className="parts-item-desc">{part.desc}</div>
                        </div>
                        <button
                          className="parts-add-btn"
                          onClick={() => handleAdd(part)}
                          title={`Add ${part.name} to scene`}
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <line x1="12" y1="5" x2="12" y2="19" />
                            <line x1="5" y1="12" x2="19" y2="12" />
                          </svg>
                          Add
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {filtered.length === 0 && (
            <div className="parts-empty">
              No parts match "{search}"
            </div>
          )}
        </div>

        {/* Profile length dialog */}
        {selectedProfile && (
          <div className="profile-length-dialog">
            <div className="profile-length-header">
              Set Length — {selectedProfile.name}
            </div>
            <div className="profile-length-body">
              <label className="profile-length-label">Length ({unitLabel})</label>
              <input
                type="number"
                className="profile-length-input"
                value={profileLength}
                onChange={(e) => setProfileLength(e.target.value)}
                min="0.01"
                step="0.1"
                autoFocus
                onKeyDown={(e) => { if (e.key === 'Enter') handleProfileConfirm(); }}
              />
            </div>
            <div className="profile-length-actions">
              <button className="profile-length-cancel" onClick={() => setSelectedProfile(null)}>Cancel</button>
              <button className="profile-length-confirm" onClick={handleProfileConfirm}>Add Part</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
