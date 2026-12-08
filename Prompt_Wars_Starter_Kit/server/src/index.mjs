import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { config, isAiConfigured } from './config.mjs';
import { getDb } from './db.mjs';
import { createAuthRouter } from './auth.mjs';
import { createReportsRouter } from './routes/reports.mjs';
import { createAdminRouter } from './routes/admin.mjs';

const app = express();

// Initialize SQLite schema, seeded admin user (from .env), and simulated starter logistics data
const db = getDb();

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

app.get('/api/health', (_req, res) => {
  const adminCount = db.prepare('SELECT COUNT(*) AS count FROM admin_users').get().count;
  res.json({
    ok: true,
    service: 'ReliefOps AI API',
    aiConfigured: isAiConfigured(),
    aiModel: isAiConfigured() ? config.geminiModel : 'deterministic-multilingual-parser',
    adminAuthConfigured: adminCount > 0,
    supportedLanguages: ['en', 'hi', 'te'],
  });
});

app.use('/api/auth', createAuthRouter());
app.use('/api/reports', createReportsRouter());
app.use('/api/admin', createAdminRouter());

const distDir = path.join(config.rootDir, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    return res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.use((err, _req, res, _next) => {
  console.error('Unhandled server error:', err);
  res.status(500).json({ error: 'Internal server error.' });
});

app.listen(config.port, () => {
  console.log(`ReliefOps AI server listening on http://localhost:${config.port}`);
  console.log(`Gemini live extraction: ${isAiConfigured() ? `enabled (${config.geminiModel})` : 'not configured (explicit fallback active)'}`);
});
