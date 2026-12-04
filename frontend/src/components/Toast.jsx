import { motion } from 'framer-motion';
import { CheckCircle, AlertCircle } from 'lucide-react';

/**
 * Floating notification toast centered safely without transform collisions.
 */
export default function Toast({ message, type = 'success' }) {
  const Icon = type === 'error' ? AlertCircle : CheckCircle;
  return (
    <div
      style={{
        position: 'fixed',
        bottom: 24,
        left: 0,
        right: 0,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
        zIndex: 9999,
        paddingInline: '1rem',
      }}
    >
      <motion.div
        role="alert"
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 10,
          padding: '12px 20px',
          borderRadius: 999,
          background: type === 'error' ? 'var(--secondary)' : 'var(--black)',
          color: '#fff',
          fontWeight: 600,
          fontSize: '0.9rem',
          boxShadow: '0 12px 30px rgba(0, 0, 0, 0.22)',
          border: '1px solid rgba(255, 255, 255, 0.12)',
        }}
      >
        <Icon size={18} color={type === 'error' ? '#fff' : 'var(--accent)'} />
        <span>{message}</span>
      </motion.div>
    </div>
  );
}
