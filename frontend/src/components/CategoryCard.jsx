import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { useProducts } from '../context/ProductsContext';

const CATEGORIES_META = [
  { name: 'Running', bg: '#e5ff00', fg: '#0f1014' },
  { name: 'Basketball', bg: '#ff4d30', fg: '#ffffff' },
  { name: 'Casual', bg: '#0f1014', fg: '#ffffff' },
  { name: 'Sports', bg: '#2563eb', fg: '#ffffff' },
  { name: 'Training', bg: '#7c3aed', fg: '#ffffff' },
  { name: 'Lifestyle', bg: '#f3f4f6', fg: '#0f1014' },
];

export function CategoryGrid() {
  const { products } = useProducts();
  return (
    <div className="category-grid">
      {CATEGORIES_META.map(({ name, bg, fg }) => {
        const count = products.filter(
          (p) => p.category.toLowerCase() === name.toLowerCase()
        ).length;
        return (
          <Link
            key={name}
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
