2027 Hard Challenge — Personal Discipline Command Center

A complete, full-stack, responsive 365-day discipline and accountability web application built for January 1, 2027 – December 31, 2027 (Asia/Kolkata timezone).

Designed as a military-inspired tactical command center with obsidian dark mode, daylight light mode, orange/red accents, live webcam capture, private browser-only IndexedDB photo storage, MongoDB persistence, Reading Planner, transformation slider gallery, and interactive 365-day analytics heatmap.

Folder Structure
text
2027-hard-challenge/
├── package.json                 # Root runner scripts (concurrently)
├── README.md
├── .gitignore
├── server/                      # Node.js + Express + MongoDB API
│   ├── .env.example
│   ├── package.json
│   ├── src/
│   │   ├── server.js            # Express entry point & static dist serving
│   │   ├── config/
│   │   │   └── db.js            # Mongoose connection + safe local JSON fallback
│   │   ├── models/
│   │   │   ├── DailyEntry.js    # Daily 5-section journal schema
│   │   │   ├── Book.js          # Reading Planner book schema
│   │   │   └── Settings.js      # Configurable targets & preferences schema
│   │   ├── repositories/
│   │   │   └── dataStore.js     # Unified DB layer (MongoDB or JSON fallback)
│   │   ├── routes/
│   │   │   └── api.js           # All REST API endpoints
│   │   └── utils/
│   │       ├── dateUtils.js     # Asia/Kolkata 365-day & midnight helpers
│   │       ├── validation.js    # Strict 5-section evaluator & sanitizer
│   │       └── analytics.js     # Streaks, monthly stats, 365-day heatmap
│   └── tests/
│       └── validation.test.js   # Node built-in test runner unit tests
└── client/                      # React 18 + Vite + Tailwind CSS + Recharts
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── postcss.config.js
    ├── tailwind.config.js
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css            # Tactical design system & animations
        ├── lib/
        │   ├── api.js           # Typed REST API client
        │   ├── indexedDb.js     # Private local photos & offline drafts DB
        │   ├── quotes.js        # Daily motivational quotes
        │   └── validation.js    # Live client-side rule validation
        ├── components/
        │   ├── CircularGauge.jsx
        │   ├── Sidebar.jsx
        │   ├── Toast.jsx
        │   └── WebcamCapture.jsx
        └── pages/
            ├── DashboardPage.jsx
            ├── CalendarPage.jsx
            ├── JournalPage.jsx
            ├── ReadingPlannerPage.jsx
            ├── GalleryPage.jsx
            ├── AnalyticsPage.jsx
            ├── RulesPage.jsx
            └── SettingsPage.jsx
Privacy & Data Persistence Architecture
Data Type	Storage	Privacy
Daily journal records (nutrition, workouts, hydration, reading)	MongoDB (dailyentries)	Structured server persistence
Reading Planner books & timelines	MongoDB (books)	Structured server persistence
User targets, reminder time & theme	MongoDB (settings)	Structured server persistence
Daily Progress Photos (selfies)	Browser IndexedDB (HardChallenge2027DB/progressPhotos)	100% private — never uploaded to any server
Offline journal drafts	Browser IndexedDB (HardChallenge2027DB/offlineDrafts)	Instant refresh/offline recovery

Local JSON Fallback: If MongoDB isn't running yet when you start the server during local setup (FALLBACK_TO_JSON=true in server/.env), the API automatically persists structured records to server/.data/fallback-store.json and displays the active mode inside Settings. Set FALLBACK_TO_JSON=false in production to strictly require MongoDB.

MongoDB Schema Summary
DailyEntry (date unique YYYY-MM-DD, dayNumber 1–365, status: not_started | partial | completed | missed, submitted, submittedAt, nutrition, workouts.workout1, workouts.workout2, workouts.gapMinutes, hydration, reading, photoMeta, sectionStatus, completionPercent).
Book (title, author, category, totalPages, currentPage, startDate, targetDate, status: planned | reading | completed, completedAt, notes, color).
Settings (nutritionPlanName, noCheatMeals, noAlcohol, workoutCount, minWorkoutMinutes, requireOutdoorWorkout, dailyWaterTargetLitres, minReadingPages, requireProgressPhoto, reminderTime, warningHoursBeforeMidnight, theme, timezone, athleteName).
REST API Endpoints
Method	Endpoint	Description
GET	/api/health	API health, DB mode (mongodb or fallback), IST server time
GET	/api/dashboard	Analytics summary, settings, today's entry, books, countdown
GET	/api/analytics	Monthly %, consistency trend, totals, 365-day heatmap
GET	/api/entries	List all saved daily entries
GET	/api/entries/:date	Load one day's journal & live evaluation
PUT	/api/entries/:date/draft	Save incomplete draft (blocks locked completed days)
POST	/api/entries/:date/submit	Validate all 5 rules, block future/duplicates, update streaks
GET	/api/books	List Reading Planner books with auto daily targets
POST	/api/books	Add book with timeline validation
PUT	/api/books/:id	Edit book timeline, pages, or completion status
DELETE	/api/books/:id	Delete book
GET	/api/settings	Fetch challenge settings
PUT	/api/settings	Update daily targets & preferences
GET	/api/export/json	Download JSON backup of server records
GET	/api/export/csv	Download spreadsheet CSV of daily entries
POST	/api/restore	Restore entries, books, and settings from JSON backup
POST	/api/reset	Reset all server data (requires { "confirm": "RESET 2027" })
Prerequisites & Installation
1. Install Prerequisites (if not already installed)
Node.js 20 LTS+ — https://nodejs.org or on Windows: winget install OpenJS.NodeJS.LTS
MongoDB Community Server (or free MongoDB Atlas cluster) — https://www.mongodb.com/try/download/community or winget install MongoDB.Server
2. Install Project Dependencies

From the 2027-hard-challenge root folder:

bash
npm install
npm install --prefix server
npm install --prefix client
3. Configure Environment Variables

Copy the example env files:

bash
cp server/.env.example server/.env
cp client/.env.example client/.env

On Windows PowerShell:

powershell
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env

Default server/.env:

env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/2027_hard_challenge
CLIENT_ORIGIN=http://localhost:5173
CHALLENGE_TIMEZONE=Asia/Kolkata
CHALLENGE_YEAR=2027
FALLBACK_TO_JSON=true
Local Development

Run both backend (http://localhost:5000) and frontend (http://localhost:5173) simultaneously:

bash
npm run dev

Or separately:

bash
npm run dev:server
npm run dev:client

Open http://localhost:5173 in Chrome, Edge, or Firefox (use localhost or HTTPS so the browser permits navigator.mediaDevices.getUserMedia webcam access).

Testing

Run backend unit tests covering 2027 date math, workout gap calculation, inclusive page counts, 5-section validation, and streak/analytics computation:

bash
npm test
Production Build & Deployment
Option A: Single-Server Deployment (Express serves React build)
bash
npm run build
NODE_ENV=production FALLBACK_TO_JSON=false npm start

The Express server automatically serves client/dist alongside /api/*.

Option B: Split Cloud Hosting (Free Tiers)
Database: MongoDB Atlas (M0 Free Cluster) — copy its mongodb+srv://... connection string into MONGODB_URI.
Backend: Render / Railway / Fly.io (Root directory: server, Start command: node src/server.js, set CLIENT_ORIGIN to your frontend domain).
Frontend: Vercel / Netlify (Root directory: client, Build command: npm run build, Output directory: dist, set VITE_API_URL=https://your-api-domain/api).
HTTPS Note: Browsers require HTTPS (or localhost) for live webcam capture. Both Vercel and Netlify provide automatic HTTPS.
Development Phases Explained
Phase 1 — Foundation & Schema: Designed modular Express + Mongoose architecture with DailyEntry, Book, and Settings models plus Asia/Kolkata 365-day date utilities and transparent local JSON fallback.
Phase 2 — Validation & Analytics Engine: Built strict 5-section verification (nutrition, two 45-min workouts + outdoor requirement + time-gap calculation, hydration target, reading pages, local photo presence), duplicate/future submission guards, streak computation, monthly stats, and 365-day heatmap generator.
Phase 3 — Client Persistence & Camera Privacy: Implemented browser-only IndexedDB storage (progressPhotos + offlineDrafts) and live getUserMedia webcam capture with HUD reticle, immediate track cleanup, error handling, and local file import fallback.
Phase 4 — Tactical Command Center UI: Built responsive dark/light theme system with obsidian/charcoal surfaces, orange/crimson accents, animated circular SVG progress gauge, animated liquid hydration wave bar, full Jan–Dec 2027 clickable calendar, complete 5-section journal, Reading Planner with schedule generator, transformation split-slider gallery with ZIP export, Recharts Analytics dashboard, Challenge Rules, and Settings backup/restore/reset.
