import { Router } from 'express';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import { seedIfEmpty, SHOEKART_PRODUCT_FILTER } from '../seed.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const SORT_MAP = {
  'price-asc': { price: 1 },
  'price-desc': { price: -1 },
  rating: { rating: -1 },
  newest: { newArrival: -1, reviews: -1 },
  popular: { reviews: -1 },
};

router.get('/', async (req, res, next) => {
  try {
    await seedIfEmpty();

    const {
      q,
      category,
      brand,
      minPrice,
      maxPrice,
      minRating,
      size,
      color,
      new: isNew,
      featured,
      sort = 'popular',
    } = req.query;

    const escapeRx = (s) => String(s).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const filter = { ...SHOEKART_PRODUCT_FILTER };
    if (q && q.trim()) {
      const rx = new RegExp(escapeRx(q), 'i');
      filter.$or = [{ name: rx }, { brand: rx }, { category: rx }];
    }
    if (category) {
      filter.category = new RegExp(`^${escapeRx(category)}$`, 'i');
    }
    if (brand) {
      const brands = String(brand).split(',').map((b) => b.trim()).filter(Boolean);
      if (brands.length) filter.brand = { $in: brands };
    }
    if (minPrice !== undefined && minPrice !== '') {
      filter.price = { ...filter.price, $gte: Number(minPrice) };
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      filter.price = { ...filter.price, $lte: Number(maxPrice) };
    }
    if (minRating) {
      filter.rating = { $gte: Number(minRating) };
    }
    if (size) {
      filter.sizes = Number(size);
    }
    if (color && color.trim()) {
      filter.colors = new RegExp(`^${escapeRx(color)}$`, 'i');
    }
    if (isNew === 'true') filter.newArrival = true;
    if (featured === 'true') filter.featured = true;

    const items = await Product.find(filter).sort(SORT_MAP[sort] || SORT_MAP.popular).lean();
    res.json({ products: items });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    await seedIfEmpty();
    const { id } = req.params;
    const idQuery = mongoose.isValidObjectId(id) ? { $or: [{ id }, { _id: id }] } : { id };
    const product = await Product.findOne({ ...SHOEKART_PRODUCT_FILTER, ...idQuery }).lean();
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }
    res.json({ product });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/reviews', requireAuth, async (req, res, next) => {
  try {
    const { id } = req.params;
    const rating = Number(req.body?.rating);
    const comment = String(req.body?.comment || '').trim();

    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5.' });
    }
    if (!comment) {
      return res.status(400).json({ message: 'Review comment is required.' });
    }

    const query = mongoose.isValidObjectId(id) ? { $or: [{ id }, { _id: id }] } : { id };
    const product = await Product.findOne(query);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    const userId = req.user._id.toString();
    if (product.reviewsList.some((r) => r.userId === userId)) {
      return res.status(409).json({ message: 'You have already reviewed this product.' });
    }

    const review = {
      userId,
      userName: req.user.name,
      rating,
      comment,
    };
    product.reviewsList.unshift(review);

    const prevCount = product.reviews || 0;
    const prevSum = (product.rating || 0) * prevCount;
    product.reviews = prevCount + 1;
    product.rating = Number(((prevSum + rating) / product.reviews).toFixed(1));

    await product.save();
    res.status(201).json({ product: product.toObject() });
  } catch (err) {
    next(err);
  }
});

export default router;
