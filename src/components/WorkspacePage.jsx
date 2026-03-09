import React, { useState, useEffect, useCallback } from 'react';

export default function WorkspacePage({ token, user, onOpenProject, onLogout, onNewProject, theme, onToggleTheme, unitSystem, onToggleUnits }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNewProject, setShowNewProject] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [creating, setCreating] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const fetchProjects = useCallback(async () => {
    try {
      const res = await fetch('/api/projects', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setProjects(data);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: newName.trim(), description: newDesc.trim() }),
      });
      if (res.ok) {
        const project = await res.json();
        setProjects((prev) => [project, ...prev]);
        setNewName('');
        setNewDesc('');
        setShowNewProject(false);
      }
    } catch {
      // ignore
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await fetch(`/api/projects/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setProjects((prev) => prev.filter((p) => p.id !== id));
        setDeleteConfirm(null);
      }
    } catch {
      // ignore
    }
  };

  const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="workspace-page">
      <header className="workspace-header">
        <div className="header-logo">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 2L2 7l10 5 10-5-10-5z" />
            <path d="M2 17l10 5 10-5" />
            <path d="M2 12l10 5 10-5" />
          </svg>
          <span>Ventio CAD</span>
        </div>
        <div className="workspace-header-right">
          <button className="btn btn-sm btn-icon" onClick={onToggleTheme} title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
            {theme === 'dark' ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="5" />
                <line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" />
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                <line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" />
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
              </svg>
            )}
          </button>
          <button className="btn btn-sm btn-icon" onClick={onToggleUnits} title={unitSystem === 'metric' ? 'Switch to imperial' : 'Switch to metric'}>
            <span style={{ fontSize: 11, fontWeight: 600 }}>{unitSystem === 'metric' ? 'mm' : 'in'}</span>
          </button>
          <div className="workspace-user">
            <div className="user-avatar">{user.name?.charAt(0).toUpperCase()}</div>
            <span>{user.name}</span>
          </div>
          <button className="btn btn-sm" onClick={onLogout}>Sign Out</button>
        </div>
      </header>

      <div className="workspace-content">
        <div className="workspace-inner">
          <div className="workspace-title-row">
            <div>
              <h1 className="workspace-title">My Projects</h1>
              <p className="workspace-subtitle">
                {projects.length} project{projects.length !== 1 ? 's' : ''} in your workspace
              </p>
            </div>
            <button className="btn btn-primary" onClick={() => setShowNewProject(true)}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              New Project
            </button>
          </div>

          {/* New Project Form */}
          {showNewProject && (
            <div className="new-project-card">
              <form onSubmit={handleCreate}>
                <div className="form-group">
                  <label htmlFor="proj-name">Project Name</label>
                  <input
                    id="proj-name"
                    type="text"
                    placeholder="e.g. Engine Assembly v2"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    required
                    autoFocus
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="proj-desc">Description (optional)</label>
                  <input
                    id="proj-desc"
                    type="text"
                    placeholder="Brief description of the project"
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                  />
                </div>
                <div className="new-project-actions">
                  <button type="button" className="btn" onClick={() => setShowNewProject(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={creating}>
                    {creating ? 'Creating...' : 'Create Project'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Projects Grid */}
          {loading ? (
            <div className="workspace-loading">
              <span className="spinner" />
              <p>Loading projects...</p>
            </div>
          ) : projects.length === 0 && !showNewProject ? (
            <div className="workspace-empty">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z" />
              </svg>
              <h3>No projects yet</h3>
              <p>Create your first project to start working with 3D models</p>
              <button className="btn btn-primary" onClick={() => setShowNewProject(true)}>
                Create First Project
              </button>
            </div>
          ) : (
            <div className="projects-grid">
              {projects.map((project) => (
                <div key={project.id} className="project-card" onClick={() => onOpenProject(project)}>
                  <div className="project-card-preview">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                      <path d="M12 2L2 7l10 5 10-5-10-5z" />
                      <path d="M2 17l10 5 10-5" />
                      <path d="M2 12l10 5 10-5" />
                    </svg>
                    {project.models && project.models.length > 0 && (
                      <span className="project-model-count">
                        {project.models.length} model{project.models.length !== 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                  <div className="project-card-body">
                    <h3 className="project-card-name">{project.name}</h3>
                    {project.description && (
                      <p className="project-card-desc">{project.description}</p>
                    )}
                    <div className="project-card-meta">
                      <span>Created {formatDate(project.createdAt)}</span>
                      <span>Updated {formatDate(project.updatedAt)}</span>
                    </div>
                  </div>
                  <div className="project-card-actions" onClick={(e) => e.stopPropagation()}>
                    {deleteConfirm === project.id ? (
                      <>
                        <span style={{ fontSize: 11, color: 'var(--danger)' }}>Delete?</span>
                        <button className="btn btn-sm" style={{ color: 'var(--danger)' }} onClick={() => handleDelete(project.id)}>
                          Yes
                        </button>
                        <button className="btn btn-sm" onClick={() => setDeleteConfirm(null)}>
                          No
                        </button>
                      </>
                    ) : (
                      <button
                        className="btn btn-sm"
                        onClick={() => setDeleteConfirm(project.id)}
                        title="Delete project"
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                        </svg>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
