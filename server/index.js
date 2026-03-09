const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// ==================== DATA DIRECTORIES ====================
const dataDir = path.join(__dirname, '..', 'data');
const uploadsDir = path.join(__dirname, '..', 'uploads');
const usersFile = path.join(dataDir, 'users.json');
const projectsFile = path.join(dataDir, 'projects.json');

[dataDir, uploadsDir].forEach((dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

function readJSON(file) {
  if (!fs.existsSync(file)) return [];
  return JSON.parse(fs.readFileSync(file, 'utf-8'));
}
function writeJSON(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

// ==================== AUTH ====================
// Simple token-based auth (uses hashed passwords, no plaintext storage)
function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Not authenticated' });
  const users = readJSON(usersFile);
  const user = users.find((u) => u.token === token);
  if (!user) return res.status(401).json({ error: 'Invalid token' });
  req.user = { id: user.id, name: user.name, email: user.email };
  next();
}

app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }
  const users = readJSON(usersFile);
  if (users.find((u) => u.email === email)) {
    return res.status(409).json({ error: 'Email already registered' });
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hashed = hashPassword(password, salt);
  const token = crypto.randomBytes(32).toString('hex');
  const user = {
    id: crypto.randomUUID(),
    name,
    email,
    salt,
    password: hashed,
    token,
    createdAt: new Date().toISOString(),
  };
  users.push(user);
  writeJSON(usersFile, users);
  res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  const users = readJSON(usersFile);
  const user = users.find((u) => u.email === email);
  if (!user) return res.status(401).json({ error: 'Invalid email or password' });
  const hashed = hashPassword(password, user.salt);
  if (hashed !== user.password) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  // Rotate token on login
  user.token = crypto.randomBytes(32).toString('hex');
  writeJSON(usersFile, users);
  res.json({ token: user.token, user: { id: user.id, name: user.name, email: user.email } });
});

app.get('/api/auth/me', authMiddleware, (req, res) => {
  res.json({ user: req.user });
});

app.post('/api/auth/logout', authMiddleware, (req, res) => {
  const users = readJSON(usersFile);
  const user = users.find((u) => u.id === req.user.id);
  if (user) {
    user.token = null;
    writeJSON(usersFile, users);
  }
  res.json({ success: true });
});

// ==================== PROJECTS ====================
app.get('/api/projects', authMiddleware, (req, res) => {
  const projects = readJSON(projectsFile).filter((p) => p.userId === req.user.id);
  res.json(projects);
});

app.post('/api/projects', authMiddleware, (req, res) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ error: 'Project name is required' });
  const projects = readJSON(projectsFile);
  const project = {
    id: crypto.randomUUID(),
    userId: req.user.id,
    name,
    description: description || '',
    models: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  projects.push(project);
  writeJSON(projectsFile, projects);
  res.json(project);
});

app.get('/api/projects/:id', authMiddleware, (req, res) => {
  const projects = readJSON(projectsFile);
  const project = projects.find((p) => p.id === req.params.id && p.userId === req.user.id);
  if (!project) return res.status(404).json({ error: 'Project not found' });
  res.json(project);
});

app.put('/api/projects/:id', authMiddleware, (req, res) => {
  const projects = readJSON(projectsFile);
  const idx = projects.findIndex((p) => p.id === req.params.id && p.userId === req.user.id);
  if (idx === -1) return res.status(404).json({ error: 'Project not found' });
  const { name, description } = req.body;
  if (name) projects[idx].name = name;
  if (description !== undefined) projects[idx].description = description;
  projects[idx].updatedAt = new Date().toISOString();
  writeJSON(projectsFile, projects);
  res.json(projects[idx]);
});

app.delete('/api/projects/:id', authMiddleware, (req, res) => {
  const projects = readJSON(projectsFile);
  const idx = projects.findIndex((p) => p.id === req.params.id && p.userId === req.user.id);
  if (idx === -1) return res.status(404).json({ error: 'Project not found' });
  // Clean up model files
  const project = projects[idx];
  if (project.models) {
    project.models.forEach((m) => {
      const filePath = path.join(uploadsDir, path.basename(m.path));
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    });
  }
  projects.splice(idx, 1);
  writeJSON(projectsFile, projects);
  res.json({ success: true });
});

// Add model to project after upload
app.post('/api/projects/:id/models', authMiddleware, (req, res) => {
  const projects = readJSON(projectsFile);
  const idx = projects.findIndex((p) => p.id === req.params.id && p.userId === req.user.id);
  if (idx === -1) return res.status(404).json({ error: 'Project not found' });
  const { modelId, filename, path: modelPath, size, format } = req.body;
  projects[idx].models.push({ modelId, filename, path: modelPath, size, format, addedAt: new Date().toISOString() });
  projects[idx].updatedAt = new Date().toISOString();
  writeJSON(projectsFile, projects);
  res.json(projects[idx]);
});

// ==================== FILE UPLOADS ====================

app.use('/uploads', express.static(uploadsDir));

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

const ALLOWED_EXTENSIONS = ['.stl', '.obj', '.gltf', '.glb', '.3mf', '.ply', '.dae'];

const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ALLOWED_EXTENSIONS.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported file type: ${ext}. Supported: ${ALLOWED_EXTENSIONS.join(', ')}`));
    }
  },
});

// Upload endpoint
app.post('/api/upload', upload.single('model'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  const ext = path.extname(req.file.originalname).toLowerCase();
  res.json({
    id: path.parse(req.file.filename).name,
    filename: req.file.originalname,
    path: `/uploads/${req.file.filename}`,
    size: req.file.size,
    format: ext.replace('.', '').toUpperCase(),
  });
});

// List uploaded models
app.get('/api/models', (req, res) => {
  const files = fs.readdirSync(uploadsDir).filter((f) => {
    const ext = path.extname(f).toLowerCase();
    return ALLOWED_EXTENSIONS.includes(ext);
  });
  res.json(
    files.map((f) => ({
      id: path.parse(f).name,
      filename: f,
      path: `/uploads/${f}`,
      format: path.extname(f).replace('.', '').toUpperCase(),
    }))
  );
});

// Delete a model
app.delete('/api/models/:id', (req, res) => {
  const files = fs.readdirSync(uploadsDir);
  const target = files.find((f) => path.parse(f).name === req.params.id);
  if (!target) return res.status(404).json({ error: 'Model not found' });
  fs.unlinkSync(path.join(uploadsDir, target));
  res.json({ success: true });
});

// Serve built frontend in production
if (process.env.NODE_ENV === 'production') {
  const distPath = path.join(__dirname, '..', 'dist');
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`CAD Viewer server running on http://localhost:${PORT}`);
});
