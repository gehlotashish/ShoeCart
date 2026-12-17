import crypto from 'crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { seedIfEmpty } from '../seed.js';

const router = Router();

function hashResetToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, phone = '' } = req.body || {};
    const rawName = String(name ?? '').trim();
    const normalizedEmail = String(email ?? '').trim().toLowerCase();
    const rawPassword = typeof password === 'string' ? password : '';
    const rawPhone = String(phone ?? '').trim();

    if (!rawName || !normalizedEmail || !rawPassword) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }
    if (rawPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    const exists = await User.findOne({ email: normalizedEmail });
    if (exists) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const hashedPassword = await bcrypt.hash(rawPassword, 10);
    const user = await User.create({
      name: rawName,
      email: normalizedEmail,
      phone: rawPhone,
      password: hashedPassword,
    });

    res.status(201).json({ token: signToken(user._id), user: user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email?.trim() || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    if ((await User.countDocuments()) === 0) {
      await seedIfEmpty();
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      console.warn(`[auth/login] Failed login attempt for ${normalizedEmail}`);
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    console.info(`[auth/login] Authenticated ${user.role} account ${normalizedEmail}`);
    res.json({ token: signToken(user._id), user: user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
});

router.post('/forgot-password', async (req, res, next) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email) {
      return res.status(400).json({ message: 'Email is required.' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.json({
        message: 'If an account exists for that email, a reset token has been generated.',
      });
    }

    const rawToken = crypto.randomBytes(24).toString('hex');
    user.resetTokenHash = hashResetToken(rawToken);
    user.resetTokenExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    const payload = {
      message: 'Password reset token generated (valid for 15 minutes).',
    };
    if (process.env.NODE_ENV !== 'production') {
      payload.devResetToken = rawToken;
    }
    res.json(payload);
  } catch (err) {
    next(err);
  }
});

router.post('/reset-password', async (req, res, next) => {
  try {
    const { token, password } = req.body || {};
    if (!token || !password) {
      return res.status(400).json({ message: 'Reset token and new password are required.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    const tokenHash = hashResetToken(String(token).trim());
    const user = await User.findOne({
      resetTokenHash: tokenHash,
      resetTokenExpires: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired reset token.' });
    }

    user.password = await bcrypt.hash(String(password), 10);
    user.resetTokenHash = null;
    user.resetTokenExpires = null;
    await user.save();

    res.json({ message: 'Password updated successfully. You can now sign in.' });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
});

router.put('/profile', requireAuth, async (req, res, next) => {
  try {
    const { name, phone, addresses } = req.body || {};
    if (typeof name === 'string' && name.trim()) {
      req.user.name = name.trim();
    }
    if (typeof phone === 'string') {
      req.user.phone = phone.trim();
    }
    if (Array.isArray(addresses)) {
      const cleaned = addresses
        .slice(0, 6)
        .filter((a) => a && String(a.street || '').trim() && String(a.city || '').trim())
        .map((a) => ({
          ...(a._id ? { _id: a._id } : {}),
          label: String(a.label || 'Home').trim().slice(0, 30),
          street: String(a.street).trim(),
          city: String(a.city).trim(),
          pincode: String(a.pincode || '').trim(),
          phone: String(a.phone || '').trim(),
          isDefault: Boolean(a.isDefault),
        }));
      if (cleaned.length && !cleaned.some((a) => a.isDefault)) {
        cleaned[0].isDefault = true;
      }
      let seenDefault = false;
      for (const addr of cleaned) {
        if (addr.isDefault) {
          if (seenDefault) addr.isDefault = false;
          seenDefault = true;
        }
      }
      req.user.addresses = cleaned;
    }
    await req.user.save();
    res.json({ user: req.user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
});

export default router;
