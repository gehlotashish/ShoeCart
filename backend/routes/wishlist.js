import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, (req, res) => {
  res.json({ ids: req.user.wishlist || [] });
});

router.put('/', requireAuth, async (req, res, next) => {
  try {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(String) : [];
    req.user.wishlist = [...new Set(ids)];
    await req.user.save();
    res.json({ ids: req.user.wishlist });
  } catch (err) {
    next(err);
  }
});

export default router;
