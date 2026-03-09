import React from 'react';

const toolLabels = {
  orbit: 'Orbit',
  pan: 'Pan',
  zoom: 'Zoom',
  select: 'Select',
  move: 'Move',
  rotate: 'Rotate',
  measure: 'Measure',
  annotate: 'Annotate',
  clip: 'Section Clip',
};

export default function StatusBar({ modelInfo, meshStats, activeTool }) {
  return (
    <div className="statusbar">
      <div className="statusbar-item">
        <span className="statusbar-dot" />
        Ready
      </div>
      {modelInfo && (
        <>
          <div className="statusbar-item">
            {modelInfo.format || '—'}
          </div>
          <div className="statusbar-item">
            V: {meshStats.vertices.toLocaleString()} | F: {meshStats.faces.toLocaleString()}
          </div>
        </>
      )}
      <div style={{ flex: 1 }} />
      <div className="statusbar-item">
        Tool: {toolLabels[activeTool] || activeTool}
      </div>
    </div>
  );
}
