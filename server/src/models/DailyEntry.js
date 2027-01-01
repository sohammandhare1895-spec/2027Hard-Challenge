import mongoose from 'mongoose';

const workoutSchema = new mongoose.Schema(
  {
    type: { type: String, trim: true, default: '' },
    duration: { type: Number, min: 0, max: 720, default: 0 },
    startTime: { type: String, trim: true, default: '' },
    location: { type: String, enum: ['outdoor', 'indoor', ''], default: '' },
    description: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const nutritionSchema = new mongoose.Schema(
  {
    breakfast: { type: String, trim: true, default: '' },
    lunch: { type: String, trim: true, default: '' },
    eveningSnacks: { type: String, trim: true, default: '' },
    dinner: { type: String, trim: true, default: '' },
    otherFood: { type: String, trim: true, default: '' },
    cheatMeal: { type: Boolean, default: false },
    alcoholConsumed: { type: Boolean, default: false },
    notes: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const hydrationSchema = new mongoose.Schema(
  {
    targetLitres: { type: Number, min: 0.5, max: 15, default: 3.8 },
    consumedLitres: { type: Number, min: 0, max: 20, default: 0 },
    logs: [
      {
        amountLitres: { type: Number, required: true },
        timestamp: { type: Date, default: Date.now },
        _id: false,
      },
    ],
  },
  { _id: false }
);

const readingSchema = new mongoose.Schema(
  {
    bookId: { type: String, default: '' },
    bookName: { type: String, trim: true, default: '' },
    author: { type: String, trim: true, default: '' },
    startPage: { type: Number, min: 0, default: 0 },
    endPage: { type: Number, min: 0, default: 0 },
    pagesRead: { type: Number, min: 0, default: 0 },
    dailyLearning: { type: String, trim: true, default: '' },
    importantQuotes: { type: String, trim: true, default: '' },
    application: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const photoMetaSchema = new mongoose.Schema(
  {
    hasLocalPhoto: { type: Boolean, default: false },
    capturedAt: { type: Date, default: null },
    storage: { type: String, default: 'indexeddb-local' },
  },
  { _id: false }
);

const dailyEntrySchema = new mongoose.Schema(
  {
    date: {
      type: String,
      required: true,
      unique: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
      index: true,
    },
    dayNumber: { type: Number, required: true, min: 1, max: 365 },
    status: {
      type: String,
      enum: ['not_started', 'partial', 'completed', 'missed'],
      default: 'not_started',
      index: true,
    },
    submitted: { type: Boolean, default: false },
    submittedAt: { type: Date, default: null },
    nutrition: { type: nutritionSchema, default: () => ({}) },
    workouts: {
      workout1: { type: workoutSchema, default: () => ({}) },
      workout2: { type: workoutSchema, default: () => ({}) },
      gapMinutes: { type: Number, default: null },
    },
    hydration: { type: hydrationSchema, default: () => ({}) },
    reading: { type: readingSchema, default: () => ({}) },
    photoMeta: { type: photoMetaSchema, default: () => ({}) },
    sectionStatus: {
      nutrition: { type: Boolean, default: false },
      workouts: { type: Boolean, default: false },
      hydration: { type: Boolean, default: false },
      reading: { type: Boolean, default: false },
      photo: { type: Boolean, default: false },
    },
    completionPercent: { type: Number, min: 0, max: 100, default: 0 },
  },
  { timestamps: true }
);

export const DailyEntry = mongoose.model('DailyEntry', dailyEntrySchema);
