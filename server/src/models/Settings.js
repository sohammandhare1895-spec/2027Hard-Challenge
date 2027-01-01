import mongoose from 'mongoose';

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: 'default' },
    nutritionPlanName: { type: String, trim: true, default: 'Clean Whole-Food Protocol' },
    noCheatMeals: { type: Boolean, default: true },
    noAlcohol: { type: Boolean, default: true },
    workoutCount: { type: Number, min: 1, max: 3, default: 2 },
    minWorkoutMinutes: { type: Number, min: 10, max: 180, default: 45 },
    requireOutdoorWorkout: { type: Boolean, default: true },
    dailyWaterTargetLitres: { type: Number, min: 0.5, max: 10, default: 3.8 },
    minReadingPages: { type: Number, min: 1, max: 200, default: 10 },
    requireProgressPhoto: { type: Boolean, default: true },
    reminderTime: { type: String, default: '21:00', match: /^\d{2}:\d{2}$/ },
    warningHoursBeforeMidnight: { type: Number, min: 1, max: 12, default: 3 },
    theme: { type: String, enum: ['dark', 'light'], default: 'dark' },
    timezone: { type: String, default: 'Asia/Kolkata' },
    athleteName: { type: String, trim: true, default: 'Operator' },
  },
  { timestamps: true }
);

export const Settings = mongoose.model('Settings', settingsSchema);
