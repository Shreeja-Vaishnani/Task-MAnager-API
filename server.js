require('dotenv').config();
const express  = require('express');
const mongoose = require('mongoose');
const Task     = require('./models/Task');

const app  = express();
const PORT = process.env.PORT || 5000;

// ── 1. Connect to MongoDB ─────────────────────────────────
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch((err) => { console.error('MongoDB connection error:', err.message); process.exit(1); });

// ── 2. Parse JSON bodies ──────────────────────────────────
app.use(express.json());

// ── 3. Request logging middleware (global) ────────────────
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// ── 4. Content-Type validation for POST / PUT ─────────────
app.use((req, res, next) => {
  if (['POST', 'PUT'].includes(req.method) && !req.is('application/json')) {
    return res.status(415).json({ error: 'Content-Type must be application/json' });
  }
  next();
});

// ── 5. Task ID validation middleware (route-level) ────────
const validateId = (req, res, next) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ error: 'Invalid task ID format' });
  }
  next();
};

// ── Routes ────────────────────────────────────────────────

// GET /tasks — get all tasks
app.get('/tasks', async (req, res, next) => {
  try {
    const tasks = await Task.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: tasks.length, data: tasks });
  } catch (err) { next(err); }
});

// GET /tasks/:id — get single task
app.get('/tasks/:id', validateId, async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });
    res.status(200).json({ success: true, data: task });
  } catch (err) { next(err); }
});

// POST /tasks — create a task
app.post('/tasks', async (req, res, next) => {
  try {
    const task = await Task.create(req.body);
    res.status(201).json({ success: true, data: task });
  } catch (err) {
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(e => e.message);
      return res.status(400).json({ error: 'Validation Error', messages });
    }
    next(err);
  }
});

// PUT /tasks/:id — update a task
app.put('/tasks/:id', validateId, async (req, res, next) => {
  try {
    const task = await Task.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!task) return res.status(404).json({ error: 'Task not found' });
    res.status(200).json({ success: true, data: task });
  } catch (err) {
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(e => e.message);
      return res.status(400).json({ error: 'Validation Error', messages });
    }
    next(err);
  }
});

// DELETE /tasks/:id — delete a task
app.delete('/tasks/:id', validateId, async (req, res, next) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });
    res.status(200).json({ success: true, message: 'Task deleted successfully' });
  } catch (err) { next(err); }
});

// ── 404 handler for undefined routes ─────────────────────
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.url} not found` });
});

// ── Global error handler (must be last) ───────────────────
app.use((err, req, res, next) => {
  console.error(`[ERROR] ${err.stack}`);
  res.status(500).json({ error: 'Something went wrong' });
});

// ── Start server ──────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
