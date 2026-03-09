import React, { useState, useRef, useCallback } from 'react';

export default function UploadModal({ onUpload, onClose }) {
  const [dragover, setDragover] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const inputRef = useRef();

  const handleFile = useCallback(
    async (file) => {
      if (!file) return;
      setError(null);
      setUploading(true);
      setProgress(0);

      const formData = new FormData();
      formData.append('model', file);

      try {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/upload');

        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) {
            setProgress(Math.round((e.loaded / e.total) * 100));
          }
        };

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            const result = JSON.parse(xhr.responseText);
            onUpload(result);
          } else {
            const errData = JSON.parse(xhr.responseText);
            setError(errData.error || 'Upload failed');
            setUploading(false);
          }
        };

        xhr.onerror = () => {
          setError('Network error. Make sure the server is running.');
          setUploading(false);
        };

        xhr.send(formData);
      } catch (err) {
        setError(err.message);
        setUploading(false);
      }
    },
    [onUpload]
  );

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      setDragover(false);
      const file = e.dataTransfer.files[0];
      handleFile(file);
    },
    [handleFile]
  );

  const handleInputChange = useCallback(
    (e) => {
      const file = e.target.files[0];
      handleFile(file);
    },
    [handleFile]
  );

  // Load a demo model (parametric shapes generated in-browser)
  const loadDemo = useCallback(
    (type) => {
      // Create a simple STL-like demo by generating a downloadable blob
      // For demo purposes, we'll use a built-in Three.js geometry approach
      onUpload({
        path: `demo:${type}`,
        filename: `${type}.demo`,
        format: 'DEMO',
        size: 0,
      });
    },
    [onUpload]
  );

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Open 3D Model</h2>

        <div
          className={`upload-zone ${dragover ? 'dragover' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragover(true);
          }}
          onDragLeave={() => setDragover(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
          {uploading ? (
            <p>Uploading... {progress}%</p>
          ) : (
            <>
              <p>Drop a file here or click to browse</p>
              <div className="formats">STL, OBJ, GLTF, GLB, PLY, DAE, 3MF</div>
            </>
          )}
          <input
            ref={inputRef}
            type="file"
            accept=".stl,.obj,.gltf,.glb,.ply,.dae,.3mf"
            style={{ display: 'none' }}
            onChange={handleInputChange}
          />
        </div>

        {uploading && (
          <div className="upload-progress">
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        {error && (
          <div style={{ marginTop: 12, padding: '8px 12px', background: 'rgba(255,86,48,0.1)', border: '1px solid rgba(255,86,48,0.3)', borderRadius: 6, color: '#ff5630', fontSize: 12 }}>
            {error}
          </div>
        )}

        <div className="sample-models">
          <h3>Demo Shapes (no upload needed)</h3>
          <button className="btn sample-btn" onClick={() => loadDemo('engine-block')}>
            <div>
              <div className="name">🔧 Engine Block</div>
              <div className="desc">Complex mechanical assembly</div>
            </div>
          </button>
          <button className="btn sample-btn" onClick={() => loadDemo('gearbox')}>
            <div>
              <div className="name">⚙️ Gear Assembly</div>
              <div className="desc">Multiple interlocking gears</div>
            </div>
          </button>
          <button className="btn sample-btn" onClick={() => loadDemo('bracket')}>
            <div>
              <div className="name">🔩 Mounting Bracket</div>
              <div className="desc">Simple structural component</div>
            </div>
          </button>
        </div>

        <div style={{ marginTop: 16, display: 'flex', justifyContent: 'flex-end' }}>
          <button className="btn" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}
