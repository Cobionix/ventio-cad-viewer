import React from 'react';

const tools = [
  {
    group: 'navigate',
    items: [
      { id: 'orbit', icon: 'M21 12a9 9 0 11-18 0 9 9 0 0118 0zM9 12a3 3 0 106 0 3 3 0 00-6 0z', label: 'Orbit' },
      { id: 'pan', icon: 'M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3', label: 'Pan' },
      { id: 'zoom', icon: 'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v6M7 10h6', label: 'Zoom' },
    ],
  },
  {
    group: 'select',
    items: [
      { id: 'select', icon: 'M3 3l7.07 16.97 2.51-7.39 7.39-2.51L3 3z', label: 'Select' },
      { id: 'move', icon: 'M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M12 3v18M3 12h18', label: 'Move' },
      { id: 'rotate', icon: 'M1 4v6h6M23 20v-6h-6M20.49 9A9 9 0 005.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 013.51 15', label: 'Rotate' },
      { id: 'measure', icon: 'M2 12h4M18 12h4M12 2v4M12 18v4M7.8 7.8L5.6 5.6M18.4 18.4l-2.2-2.2M7.8 16.2l-2.2 2.2M18.4 5.6l-2.2 2.2', label: 'Measure' },
      { id: 'annotate', icon: 'M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z', label: 'Annotate' },
    ],
  },
  {
    group: 'view',
    items: [
      { id: 'clip', icon: 'M9 3h6M9 21h6M20 9v6M4 9v6', label: 'Section Clip' },
      { id: 'fitAll', icon: 'M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7', label: 'Fit All', action: true },
    ],
  },
];

const viewModes = [
  { id: 'solid', label: 'Solid' },
  { id: 'wireframe', label: 'Wire' },
  { id: 'xray', label: 'X-Ray' },
];

export default function Toolbar({
  activeTool,
  onToolChange,
  viewMode,
  onViewModeChange,
  onCameraView,
}) {
  return (
    <div className="toolbar">
      {tools.map((group) => (
        <div key={group.group} className="toolbar-group">
          {group.items.map((tool) => (
            <button
              key={tool.id}
              className={`toolbar-btn ${!tool.action && activeTool === tool.id ? 'active' : ''}`}
              onClick={() => tool.action ? onCameraView?.('fitAll') : onToolChange(tool.id)}
              title={tool.label}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d={tool.icon} />
              </svg>
            </button>
          ))}
        </div>
      ))}
      <div className="toolbar-spacer" />
      <div className="toolbar-group">
        {viewModes.map((mode) => (
          <button
            key={mode.id}
            className={`toolbar-btn ${viewMode === mode.id ? 'active' : ''}`}
            onClick={() => onViewModeChange(mode.id)}
            title={mode.label}
          >
            <span style={{ fontSize: 9, fontWeight: 600 }}>{mode.label.slice(0, 3).toUpperCase()}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
