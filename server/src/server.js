import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { connectDatabase } from './config/db.js';
import apiRouter from './routes/api.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 5000);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || origin === CLIENT_ORIGIN || origin.startsWith('http://localhost:')) {
        return cb(null, true);
      }
      return cb(new Error('Blocked by CORS policy'));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));

app.use('/api', apiRouter);

// Serve production frontend build if present
const clientDist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// 404 handler for API routes
app.use('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

// Centralized Error Middleware
app.use((err, _req, res, _next) => {
  console.error('[API Error]', err);
  const status = err.name === 'ValidationError' ? 400 : err.name === 'CastError' ? 400 : 500;
  res.status(status).json({
    error: err.message || 'Internal server error',
  });
});

async function bootstrap() {
  await connectDatabase();
  app.listen(PORT, () => {
    console.log(`[Server] 2027 Hard Challenge API running at http://localhost:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('[Fatal]', err);
  process.exit(1);
});
