import dotenv from 'dotenv';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..', '..');

dotenv.config({ path: path.join(rootDir, '.env') });

const ephemeralSecret = crypto.randomBytes(32).toString('hex');

export const config = {
  rootDir,
  port: Number(process.env.PORT || 4000),
  dbPath: path.resolve(rootDir, process.env.DB_PATH || './data/reliefops.sqlite'),
  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  geminiModel: (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim(),
  adminUsername: (process.env.ADMIN_USERNAME || '').trim(),
  adminPassword: process.env.ADMIN_PASSWORD || '',
  sessionSecret: (process.env.SESSION_SECRET || '').trim() || ephemeralSecret,
  isProduction: process.env.NODE_ENV === 'production',
};

export function isAiConfigured() {
  return Boolean(config.geminiApiKey);
}

export function isAdminAuthConfigured() {
  return Boolean(config.adminUsername && config.adminPassword);
}
