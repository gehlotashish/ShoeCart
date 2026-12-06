import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const getSecret = () => {
  const secret = process.env.JWT_SECRET;
  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  if (!secret && isProd) {
    throw new Error('JWT_SECRET environment variable is required in production.');
  }
  return secret || 'shoekart_dev_secret_change_me';
};

/**
 * Sign a JWT token for a given user ID.
 */
export function signToken(userId) {
  return jwt.sign({ sub: userId.toString() }, getSecret(), { expiresIn: '7d' });
}

/**
 * Require a valid Bearer JWT and attach the corresponding User document to req.user.
 */
export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) {
      return res.status(401).json({ message: 'Authentication required.' });
    }
    const payload = jwt.verify(token, getSecret());
    const user = await User.findById(payload.sub);
    if (!user) {
      return res.status(401).json({ message: 'Invalid session.' });
    }
    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: 'Invalid or expired token.' });
  }
}

/**
 * Require authenticated user with admin role.
 */
export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required.' });
  }
  next();
}

/**
 * Attach req.user when a valid Bearer JWT is provided, otherwise continue anonymously.
 */
export async function optionalAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (token) {
      const payload = jwt.verify(token, getSecret());
      const user = await User.findById(payload.sub);
      if (user) req.user = user;
    }
  } catch {
    // Ignore invalid optional token and continue as guest
  }
  next();
}
