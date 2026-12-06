import { motion } from 'framer-motion';
import { CheckCircle, AlertCircle } from 'lucide-react';

/**
 * Floating notification toast with glassmorphic styling and smooth enter/exit transitions.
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
        initial={{ opacity: 0, y: 24, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.95 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 10,
          padding: '12px 22px',
          borderRadius: 999,
          background:
            type === 'error'
              ? 'rgba(229, 62, 34, 0.95)'
              : 'rgba(12, 13, 18, 0.92)',
          backdropFilter: 'blur(16px)',
          color: '#fff',
          fontWeight: 600,
          fontSize: '0.88rem',
          boxShadow: '0 16px 38px rgba(12, 13, 18, 0.28)',
          border:
            type === 'error'
              ? '1px solid rgba(255, 255, 255, 0.22)'
              : '1px solid rgba(229, 255, 0, 0.25)',
        }}
      >
        <Icon size={18} color={type === 'error' ? '#fff' : 'var(--accent)'} />
        <span>{message}</span>
      </motion.div>
    </div>
  );
}
