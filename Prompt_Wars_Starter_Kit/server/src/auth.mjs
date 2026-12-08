import crypto from 'node:crypto';
import express from 'express';
import { config } from './config.mjs';
import { getDb, verifyPasswordHash } from './db.mjs';

const COOKIE_NAME = 'reliefops_admin_session';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

function timingSafeMatch(a, b) {
  const bufA = Buffer.from(String(a), 'utf8');
  const bufB = Buffer.from(String(b), 'utf8');
  if (bufA.length !== bufB.length) {
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

function signSession(payload) {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', config.sessionSecret)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) {
    return null;
  }
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', config.sessionSecret)
    .update(encoded)
    .digest('base64url');

  if (!timingSafeMatch(sig, expectedSig)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload.sub || !payload.exp || Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function requireAdmin(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  const session = verifySessionToken(token);
  if (!session) {
    return res.status(401).json({
      error: 'Admin authentication required.',
    });
  }
  req.admin = { username: session.sub, role: session.role || 'government_admin' };
  return next();
}

export function createAuthRouter() {
  const router = express.Router();

  router.post('/login', (req, res) => {
    const db = getDb();
    const adminCount = db.prepare('SELECT COUNT(*) AS count FROM admin_users').get().count;
    if (adminCount === 0) {
      return res.status(503).json({
        error: 'Admin authentication is not configured on the server. Set ADMIN_USERNAME and ADMIN_PASSWORD in .env.',
      });
    }

    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required.' });
    }

    const adminUser = db.prepare('SELECT id, username, password_hash, role FROM admin_users WHERE username = ?').get(username);
    if (!adminUser || !verifyPasswordHash(password, adminUser.password_hash)) {
      return res.status(401).json({ error: 'Invalid government admin credentials.' });
    }

    const token = signSession({
      sub: adminUser.username,
      role: adminUser.role,
      iat: Date.now(),
      exp: Date.now() + SESSION_TTL_MS,
    });

    res.cookie(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: config.isProduction,
      path: '/',
      maxAge: SESSION_TTL_MS,
    });

    return res.json({
      authenticated: true,
      admin: { username: adminUser.username, role: adminUser.role },
    });
  });

  router.post('/logout', (_req, res) => {
    res.clearCookie(COOKIE_NAME, { path: '/' });
    return res.json({ authenticated: false });
  });

  router.get('/me', (req, res) => {
    const session = verifySessionToken(req.cookies?.[COOKIE_NAME]);
    if (!session) {
      return res.status(401).json({ authenticated: false });
    }
    return res.json({
      authenticated: true,
      admin: { username: session.sub, role: session.role },
    });
  });

  return router;
}
