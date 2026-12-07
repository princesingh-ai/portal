const jwt = require('jsonwebtoken');

if (!process.env.JWT_SECRET) {
  console.warn('JWT_SECRET is not set; using an insecure development secret.');
}

const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-secret-change-me';
const JWT_TTL = process.env.JWT_TTL || '30d';

const signToken = user =>
  jwt.sign({phoneNumber: user.phoneNumber}, JWT_SECRET, {
    subject: user.id,
    expiresIn: JWT_TTL,
  });

const verifyToken = token => jwt.verify(token, JWT_SECRET);

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) {
    return res.status(401).json({error: 'Missing bearer token.'});
  }
  try {
    const payload = verifyToken(token);
    req.user = {id: payload.sub, phoneNumber: payload.phoneNumber};
    next();
  } catch {
    res.status(401).json({error: 'Invalid or expired token.'});
  }
}

module.exports = {signToken, verifyToken, requireAuth};
