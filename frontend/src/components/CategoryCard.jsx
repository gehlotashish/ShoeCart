import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { useProducts } from '../context/ProductsContext';

const CATEGORIES_META = [
  { name: 'Running', tag: 'Track & Road', tone: 'volt', glow: 'rgba(12, 13, 18, 0.14)' },
  { name: 'Basketball', tag: 'Court Icons', tone: 'dark', glow: 'rgba(255, 77, 48, 0.35)' },
  { name: 'Casual', tag: 'Daily Rotation', tone: 'light', glow: 'rgba(229, 255, 0, 0.32)' },
  { name: 'Sports', tag: 'Performance', tone: 'dark', glow: 'rgba(56, 189, 248, 0.28)' },
  { name: 'Training', tag: 'Gym & Turf', tone: 'light', glow: 'rgba(255, 77, 48, 0.2)' },
  { name: 'Lifestyle', tag: 'Streetwear', tone: 'dark', glow: 'rgba(229, 255, 0, 0.26)' },
];

export function CategoryGrid() {
  const { products } = useProducts();
  return (
    <div className="category-grid">
      {CATEGORIES_META.map(({ name, tag, tone, glow }, idx) => {
        const count = products.filter(
          (p) => p.category.toLowerCase() === name.toLowerCase()
        ).length;
        return (
          <motion.div
            key={name}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
          >
            <Link
              to={`/category/${name}`}
              className={`category-card category-card--${tone}`}
              style={{ '--cat-glow': glow }}
            >
              <div className="category-card__top">
                <span className="category-card__count">
                  {count} {count === 1 ? 'pair' : 'pairs'}
                </span>
                <ArrowUpRight size={18} />
              </div>
              <div className="category-card__bottom">
                <span className="category-card__tag">{tag}</span>
                <span className="category-card__name">{name}</span>
              </div>
            </Link>
          </motion.div>
        );
      })}
    </div>
  );
}

export default function CategoryCard({ name, tone = 'dark' }) {
  return (
    <Link to={`/category/${name}`} className={`category-card category-card--${tone}`}>
      <div className="category-card__top">
        <span className="category-card__count">Explore</span>
        <ArrowUpRight size={18} />
      </div>
      <div className="category-card__bottom">
        <span className="category-card__tag">Collection</span>
        <span className="category-card__name">{name}</span>
      </div>
    </Link>
  );
}
