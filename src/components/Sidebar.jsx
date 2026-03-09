import React, { useState } from 'react';

function TreeNode({ node, selectedPart, onSelectPart, depth = 0, unitSystem }) {
  const [expanded, setExpanded] = useState(true);
  const hasChildren = node.children && node.children.length > 0;

  // Format name: convert [Xm] suffix to selected unit
  const displayName = (node.name || 'Unnamed').replace(/\[(\d+\.?\d*)m\]/, (_, meters) => {
    const m = parseFloat(meters);
    if (unitSystem === 'imperial') {
      const inches = m * 39.3701;
      return inches >= 12 ? `[${(inches / 12).toFixed(2)} ft]` : `[${inches.toFixed(2)} in]`;
    }
    return `[${meters}m]`;
  });

  return (
    <div>
      <div
        className={`tree-node ${selectedPart === node.name ? 'selected' : ''}`}
        style={{ paddingLeft: 8 + depth * 16 }}
        onClick={() => {
          onSelectPart(node.name);
          if (hasChildren) setExpanded(!expanded);
        }}
      >
        {hasChildren && (
          <span className={`tree-toggle ${expanded ? 'expanded' : ''}`}>
            <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor">
              <path d="M3 1l4 4-4 4z" />
            </svg>
          </span>
        )}
        <svg className="tree-node-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          {node.type === 'mesh' ? (
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
          ) : (
            <path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z" />
          )}
        </svg>
        <span>{displayName}</span>
      </div>
      {hasChildren && expanded && (
        <div className="tree-children">
          {node.children.map((child, i) => (
            <TreeNode key={i} node={child} selectedPart={selectedPart} onSelectPart={onSelectPart} depth={depth + 1} unitSystem={unitSystem} />
          ))}
        </div>
      )}
    </div>
  );
}

function TreePanel({ modelTree, selectedPart, onSelectPart, unitSystem }) {
  if (!modelTree || modelTree.length === 0) {
    return (
      <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 20, fontSize: 12 }}>
        No model loaded
      </div>
    );
  }
  return (
    <div>
      {modelTree.map((node, i) => (
        <TreeNode key={i} node={node} selectedPart={selectedPart} onSelectPart={onSelectPart} unitSystem={unitSystem} />
      ))}
    </div>
  );
}

function PropertiesPanel({ modelInfo, meshStats, selectedPart }) {
  return (
    <div>
      <div className="properties-section">
        <div className="properties-title">Model Info</div>
        <div className="properties-row">
          <span className="properties-label">File</span>
          <span className="properties-value">{modelInfo?.filename || '—'}</span>
        </div>
        <div className="properties-row">
          <span className="properties-label">Format</span>
          <span className="properties-value">{modelInfo?.format || '—'}</span>
        </div>
        <div className="properties-row">
          <span className="properties-label">Size</span>
          <span className="properties-value">
            {modelInfo?.size ? `${(modelInfo.size / 1024 / 1024).toFixed(2)} MB` : '—'}
          </span>
        </div>
      </div>
      <div className="properties-section">
        <div className="properties-title">Mesh Statistics</div>
        <div className="properties-row">
          <span className="properties-label">Vertices</span>
          <span className="properties-value">{meshStats.vertices.toLocaleString()}</span>
        </div>
        <div className="properties-row">
          <span className="properties-label">Faces</span>
          <span className="properties-value">{meshStats.faces.toLocaleString()}</span>
        </div>
      </div>
      {selectedPart && (
        <div className="properties-section">
          <div className="properties-title">Selected Part</div>
          <div className="properties-row">
            <span className="properties-label">Name</span>
            <span className="properties-value">{selectedPart}</span>
          </div>
        </div>
      )}
    </div>
  );
}

function AnnotationsPanel({ annotations, onDeleteAnnotation }) {
  if (!annotations || annotations.length === 0) {
    return (
      <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 20, fontSize: 12 }}>
        No annotations. Use the annotate tool to add notes.
      </div>
    );
  }
  return (
    <div>
      {annotations.map((ann, i) => (
        <div key={i} className="annotation-item">
          <div>
            <div className="text">{ann.text}</div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
              ({ann.x.toFixed(2)}, {ann.y.toFixed(2)}, {ann.z.toFixed(2)})
            </div>
          </div>
          <button className="annotation-delete" onClick={() => onDeleteAnnotation(i)}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      ))}
    </div>
  );
}

const tabs = [
  { id: 'tree', label: 'Tree' },
  { id: 'properties', label: 'Properties' },
  { id: 'annotations', label: 'Notes' },
];

export default function Sidebar({
  tab,
  onTabChange,
  modelTree,
  modelInfo,
  selectedPart,
  onSelectPart,
  annotations,
  onDeleteAnnotation,
  meshStats,
  unitSystem,
}) {
  return (
    <div className="sidebar">
      <div className="sidebar-tabs">
        {tabs.map((t) => (
          <button
            key={t.id}
            className={`sidebar-tab ${tab === t.id ? 'active' : ''}`}
            onClick={() => onTabChange(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="sidebar-content">
        {tab === 'tree' && (
          <TreePanel modelTree={modelTree} selectedPart={selectedPart} onSelectPart={onSelectPart} unitSystem={unitSystem} />
        )}
        {tab === 'properties' && (
          <PropertiesPanel modelInfo={modelInfo} meshStats={meshStats} selectedPart={selectedPart} />
        )}
        {tab === 'annotations' && (
          <AnnotationsPanel annotations={annotations} onDeleteAnnotation={onDeleteAnnotation} />
        )}
      </div>
    </div>
  );
}
