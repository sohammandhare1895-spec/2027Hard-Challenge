import mongoose from 'mongoose';

const bookSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 180 },
    author: { type: String, trim: true, default: '', maxlength: 140 },
    category: {
      type: String,
      enum: ['nonfiction', 'self-improvement', 'psychology', 'biography', 'health', 'business', 'philosophy', 'other'],
      default: 'self-improvement',
    },
    totalPages: { type: Number, required: true, min: 1, max: 5000 },
    currentPage: { type: Number, min: 0, default: 0 },
    startDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    targetDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    status: {
      type: String,
      enum: ['planned', 'reading', 'completed'],
      default: 'planned',
    },
    completedAt: { type: Date, default: null },
    notes: { type: String, trim: true, default: '' },
    color: { type: String, default: '#FF5C1A' },
  },
  { timestamps: true }
);

export const Book = mongoose.model('Book', bookSchema);
