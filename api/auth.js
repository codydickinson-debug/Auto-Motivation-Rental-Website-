// ── auth.js — staff password gate for the rental dashboard ──
// POST { password } → { token } if correct, 401 otherwise.
// The token is an HMAC of a fixed phrase + today's date, so tokens rotate
// daily and can't be guessed without STAFF_SECRET. Same pattern as the
// buying-site auth — copy/edit there if you tweak this.

const crypto = require('crypto');

function todayKey() {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD UTC
}

function signToken() {
  const secret = process.env.STAFF_SECRET || 'CHANGE_ME_IN_VERCEL_ENV';
  return crypto.createHmac('sha256', secret).update('rental-staff:' + todayKey()).digest('hex');
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return false;
  const expected = signToken();
  if (token.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(token), Buffer.from(expected));
}

// Pull a token from common header / query positions.
function tokenFromReq(req) {
  return (
    (req.headers && (req.headers['x-staff-token'] || (req.headers.authorization || '').replace(/^Bearer\s+/i, ''))) ||
    (req.query && req.query.token) ||
    null
  );
}

function requireStaff(req, res) {
  const tk = tokenFromReq(req);
  if (!verifyToken(tk)) {
    res.status(401).json({ error: 'unauthorized' });
    return false;
  }
  return true;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const expectedPw = process.env.STAFF_PASSWORD;
  if (!expectedPw) {
    return res.status(500).json({ error: 'Staff password not configured on server' });
  }

  const { password } = req.body || {};
  // Constant-time compare so attackers can't infer password length from timing.
  let match = false;
  if (typeof password === 'string' && password.length > 0) {
    const a = Buffer.from(password.padEnd(64, '\0').slice(0, 64));
    const b = Buffer.from(expectedPw.padEnd(64, '\0').slice(0, 64));
    match = crypto.timingSafeEqual(a, b) && password.length === expectedPw.length;
  }
  if (!match) {
    await new Promise(r => setTimeout(r, 400)); // throttle brute force
    return res.status(401).json({ error: 'invalid_password' });
  }

  return res.json({ token: signToken() });
};

module.exports.verifyToken = verifyToken;
module.exports.tokenFromReq = tokenFromReq;
module.exports.requireStaff = requireStaff;
