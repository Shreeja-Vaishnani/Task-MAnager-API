const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  title:       { type: String, required: [true, 'Title is required'] },
  description: { type: String, default: '' },
  completed:   { type: Boolean, default: false },
  priority:    { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
  createdAt:   { type: Date, default: Date.now },
});

// Pre-save hook: trim whitespace from title
taskSchema.pre('save', function (next) {
  this.title = this.title.trim();
  next();
});

module.exports = mongoose.model('Task', taskSchema);
