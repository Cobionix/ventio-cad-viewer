import React, { useState, useCallback, useEffect } from 'react';
import LoginPage from './components/LoginPage';
import WorkspacePage from './components/WorkspacePage';
import Header from './components/Header';
import Toolbar from './components/Toolbar';
import Sidebar from './components/Sidebar';
import ViewerCanvas from './components/ViewerCanvas';
import UploadModal from './components/UploadModal';
import PartsLibrary from './components/PartsLibrary';
import StatusBar from './components/StatusBar';

export default function App() {
  // Theme state
  const [theme, setTheme] = useState(() => localStorage.getItem('ventio_theme') || 'dark');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('ventio_theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  // Unit system state
  const [unitSystem, setUnitSystem] = useState(() => localStorage.getItem('ventio_units') || 'metric');

  useEffect(() => {
    localStorage.setItem('ventio_units', unitSystem);
  }, [unitSystem]);

  const toggleUnits = useCallback(() => {
    setUnitSystem((prev) => (prev === 'metric' ? 'imperial' : 'metric'));
  }, []);

  // Auth state
  const [token, setToken] = useState(() => localStorage.getItem('ventio_token'));
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('ventio_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [page, setPage] = useState(token ? 'workspace' : 'login');
  const [currentProject, setCurrentProject] = useState(null);

  // Viewer state
  const [modelUrl, setModelUrl] = useState(null);
  const [modelInfo, setModelInfo] = useState(null);
  const [showUpload, setShowUpload] = useState(false);
  const [showPartsLibrary, setShowPartsLibrary] = useState(false);
  const [sidebarTab, setSidebarTab] = useState('tree');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [viewMode, setViewMode] = useState('solid');
  const [activeTool, setActiveTool] = useState('orbit');
  const [clipping, setClipping] = useState({ enabled: false, x: 0, y: 0, z: 0 });
  const [exploded, setExploded] = useState(0);
  const [selectedPart, setSelectedPart] = useState(null);
  const [modelTree, setModelTree] = useState([]);
  const [annotations, setAnnotations] = useState([]);
  const [cameraView, setCameraView] = useState(null);
  const [meshStats, setMeshStats] = useState({ vertices: 0, faces: 0 });

  // Expose state setters globally for toolbar panels in ViewerCanvas
  useEffect(() => {
    window.__setClipping = setClipping;
    window.__setExploded = setExploded;
    window.__setCameraView = setCameraView;
    return () => {
      delete window.__setClipping;
      delete window.__setExploded;
      delete window.__setCameraView;
    };
  }, []);

  // Validate token on mount
  useEffect(() => {
    if (!token) return;
    fetch('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => {
        if (!res.ok) {
          handleLogout();
        } else {
          res.json().then((data) => {
            setUser(data.user);
            setPage('workspace');
          });
        }
      })
      .catch(() => handleLogout());
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleLogin = useCallback((newToken, newUser) => {
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem('ventio_token', newToken);
    localStorage.setItem('ventio_user', JSON.stringify(newUser));
    setPage('workspace');
  }, []);

  const handleLogout = useCallback(() => {
    if (token) {
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    setToken(null);
    setUser(null);
    setCurrentProject(null);
    localStorage.removeItem('ventio_token');
    localStorage.removeItem('ventio_user');
    setPage('login');
  }, [token]);

  const handleOpenProject = useCallback((project) => {
    setCurrentProject(project);
    // If project has models, load the first one
    if (project.models && project.models.length > 0) {
      const m = project.models[0];
      setModelUrl(m.path);
      setModelInfo({ filename: m.filename, format: m.format, size: m.size });
    } else {
      setModelUrl(null);
      setModelInfo(null);
    }
    setSelectedPart(null);
    setAnnotations([]);
    setExploded(0);
    setClipping({ enabled: false, x: 0, y: 0, z: 0 });
    setModelTree([]);
    setMeshStats({ vertices: 0, faces: 0 });
    setPage('viewer');
  }, []);

  const handleBackToWorkspace = useCallback(() => {
    setCurrentProject(null);
    setModelUrl(null);
    setModelInfo(null);
    setPage('workspace');
  }, []);

  const handleModelLoaded = useCallback((info) => {
    setModelInfo(info);
    if (info.tree) setModelTree(info.tree);
    if (info.stats) setMeshStats(info.stats);
  }, []);

  const handleUpload = useCallback((result) => {
    setModelUrl(result.path);
    setModelInfo({ filename: result.filename, format: result.format, size: result.size });
    setShowUpload(false);
    setSelectedPart(null);
    setAnnotations([]);
    setExploded(0);
    setClipping({ enabled: false, x: 0, y: 0, z: 0 });

    // Save model to current project
    if (currentProject && token && result.id) {
      fetch(`/api/projects/${currentProject.id}/models`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          modelId: result.id,
          filename: result.filename,
          path: result.path,
          size: result.size,
          format: result.format,
        }),
      }).catch(() => {});
    }
  }, [currentProject, token]);

  const handleAddPart = useCallback((partId, opts) => {
    // If no model is loaded, create a blank scene first
    if (!modelUrl) {
      setModelUrl('demo:bracket');
    }
    // Use the bridge to add the part to the current 3D scene
    setTimeout(() => {
      window.__addPartToScene?.(partId, opts);
    }, modelUrl ? 0 : 500);
  }, [modelUrl]);

  // ==================== LOGIN PAGE ====================
  if (page === 'login') {
    return <LoginPage onLogin={handleLogin} theme={theme} onToggleTheme={toggleTheme} />;
  }

  // ==================== WORKSPACE PAGE ====================
  if (page === 'workspace') {
    return (
      <WorkspacePage
        token={token}
        user={user}
        onOpenProject={handleOpenProject}
        onLogout={handleLogout}
        theme={theme}
        onToggleTheme={toggleTheme}
        unitSystem={unitSystem}
        onToggleUnits={toggleUnits}
      />
    );
  }

  // ==================== VIEWER PAGE ====================
  return (
    <div className="app">
      <Header
        modelInfo={modelInfo}
        onUpload={() => setShowUpload(true)}
        onOpenPartsLibrary={() => setShowPartsLibrary(true)}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        projectName={currentProject?.name}
        onBackToWorkspace={handleBackToWorkspace}
        userName={user?.name}
        onLogout={handleLogout}
        theme={theme}
        onToggleTheme={toggleTheme}
        unitSystem={unitSystem}
        onToggleUnits={toggleUnits}
      />
      <div className="main-layout">
        <Toolbar
          activeTool={activeTool}
          onToolChange={setActiveTool}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          clipping={clipping}
          onClippingChange={setClipping}
          exploded={exploded}
          onExplodedChange={setExploded}
          cameraView={cameraView}
          onCameraView={setCameraView}
        />
        <div className="viewer-area">
          <ViewerCanvas
            modelUrl={modelUrl}
            viewMode={viewMode}
            activeTool={activeTool}
            clipping={clipping}
            exploded={exploded}
            selectedPart={selectedPart}
            onSelectPart={setSelectedPart}
            onModelLoaded={handleModelLoaded}
            annotations={annotations}
            onAddAnnotation={(a) => setAnnotations((prev) => [...prev, a])}
            cameraView={cameraView}
            onCameraViewReset={() => setCameraView(null)}
            theme={theme}
            unitSystem={unitSystem}
          />
        </div>
        {sidebarOpen && (
          <Sidebar
            tab={sidebarTab}
            onTabChange={setSidebarTab}
            modelTree={modelTree}
            modelInfo={modelInfo}
            selectedPart={selectedPart}
            onSelectPart={setSelectedPart}
            annotations={annotations}
            onDeleteAnnotation={(i) =>
              setAnnotations((prev) => prev.filter((_, idx) => idx !== i))
            }
            meshStats={meshStats}
            unitSystem={unitSystem}
          />
        )}
      </div>
      <StatusBar modelInfo={modelInfo} meshStats={meshStats} activeTool={activeTool} />
      {showUpload && (
        <UploadModal onUpload={handleUpload} onClose={() => setShowUpload(false)} />
      )}
      {showPartsLibrary && (
        <PartsLibrary onAddPart={handleAddPart} onClose={() => setShowPartsLibrary(false)} unitSystem={unitSystem} />
      )}
    </div>
  );
}
