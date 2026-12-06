import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { useProducts } from '../context/ProductsContext';

const CATEGORIES_META = [
  { name: 'Running', bg: 'linear-gradient(135deg, #ecff2e 0%, #d4ee00 100%)', fg: '#0c0d12' },
  { name: 'Basketball', bg: 'linear-gradient(135deg, #ff6347 0%, #e53e22 100%)', fg: '#ffffff' },
  { name: 'Casual', bg: 'linear-gradient(135deg, #1b1d26 0%, #0c0d12 100%)', fg: '#ffffff' },
  { name: 'Sports', bg: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)', fg: '#ffffff' },
  { name: 'Training', bg: 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)', fg: '#ffffff' },
  { name: 'Lifestyle', bg: 'linear-gradient(135deg, #f8f9fb 0%, #e6e9ef 100%)', fg: '#0c0d12' },
];

export function CategoryGrid() {
  const { products } = useProducts();
  return (
    <div className="category-grid">
      {CATEGORIES_META.map(({ name, bg, fg }, idx) => {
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
              className="category-card"
              style={{ background: bg, color: fg }}
            >
              <div className="category-card__top">
                <span className="category-card__count">
                  {count} {count === 1 ? 'pair' : 'pairs'}
                </span>
                <ArrowUpRight size={18} />
              </div>
              <span className="category-card__name">{name}</span>
            </Link>
          </motion.div>
        );
      })}
    </div>
  );
}

export default function CategoryCard({ name, color }) {
  return (
    <Link
      to={`/category/${name}`}
      className="category-card"
      style={{ background: color, color: color === '#111' ? '#fff' : '#111' }}
    >
      <div className="category-card__top">
        <span className="category-card__count">Explore</span>
        <ArrowUpRight size={18} />
      </div>
      <span className="category-card__name">{name}</span>
    </Link>
  );
}
