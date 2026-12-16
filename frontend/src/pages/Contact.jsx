import { useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, Phone, MapPin, ChevronDown } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../utils/api';

const FAQS = [
  {
    q: 'How long does delivery take?',
    a: 'Standard orders arrive within 2–5 business days. Orders of ₹1,999 or more qualify for free express delivery.',
  },
  {
    q: 'What is your return & exchange policy?',
    a: 'Unworn shoes in original packaging can be returned or exchanged within 30 days of delivery.',
  },
  {
    q: 'Are all sneakers authentic?',
    a: 'Yes, every pair sold on ShoeKart is 100% genuine and sourced directly from verified brand distributors.',
  },
];

/**
 * Customer support, contact form (saved to MongoDB), and interactive FAQ page.
 */
export default function Contact() {
  const { showToast } = useToast();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);

  const update = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest('/api/contact', {
        method: 'POST',
        body: form,
      });
      showToast('Message sent! Our support team will reply soon.');
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      showToast(err.message || 'Could not send message', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="page">
      <div className="container" style={{ paddingTop: '2rem', paddingBottom: '4rem' }}>
        <motion.section
          className="page-hero page-hero--compact"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <div>
            <span className="page-hero__eyebrow">24/7 Support</span>
            <h1 className="section-title" style={{ color: '#fff' }}>
              Contact &amp; Support
            </h1>
            <p className="page-hero__desc">
              Questions about UK sizing, order tracking, or 30-day exchanges? Send us a note and
              we&apos;ll get right back to you.
            </p>
          </div>
        </motion.section>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '2rem',
            alignItems: 'start',
          }}
        >
          <form className="form-page" style={{ maxWidth: '100%', margin: 0 }} onSubmit={handleSubmit}>
            <h2 style={{ marginTop: 0, fontFamily: 'var(--font-display)' }}>Send a Message</h2>

            <label htmlFor="c-name">Name</label>
            <input id="c-name" required value={form.name} onChange={update('name')} placeholder="Your name" />

            <label htmlFor="c-email">Email</label>
            <input id="c-email" type="email" required value={form.email} onChange={update('email')} placeholder="you@example.com" />

            <label htmlFor="c-subject">Subject</label>
            <input id="c-subject" required value={form.subject} onChange={update('subject')} placeholder="Order inquiry / Sizing help" />

            <label htmlFor="c-msg">Message</label>
            <textarea id="c-msg" rows={4} required value={form.message} onChange={update('message')} placeholder="How can we help?" />

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
              {submitting ? 'Sending...' : 'Send Message'}
            </button>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div
              className="premium-card"
              style={{
                background: 'var(--surface)',
                padding: '1.6rem',
                display: 'grid',
                gap: '1rem',
              }}
            >
              <h2 style={{ margin: 0, fontFamily: 'var(--font-display)' }}>Reach Us Directly</h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <Mail size={18} color="var(--secondary)" /> <span>support@shoekart.in</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <Phone size={18} color="var(--secondary)" /> <span>+91 1800-555-0199</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <MapPin size={18} color="var(--secondary)" /> <span>Bengaluru, Karnataka, India</span>
              </div>
            </div>

            <div className="premium-card" style={{ padding: '1.6rem' }}>
              <h2 style={{ marginTop: 0, fontFamily: 'var(--font-display)' }}>Frequently Asked Questions</h2>
              <div style={{ display: 'grid', gap: '0.65rem' }}>
                {FAQS.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div
                      key={item.q}
                      style={{
                        border: '1px solid var(--gray-200)',
                        borderRadius: 'var(--radius)',
                        overflow: 'hidden',
                        background: isOpen ? 'var(--gray-50)' : 'var(--white)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                        aria-expanded={isOpen}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          padding: '0.85rem 1rem',
                          border: 'none',
                          background: 'transparent',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '0.75rem',
                          fontWeight: 700,
                          fontSize: '0.94rem',
                        }}
                      >
                        <span>{item.q}</span>
                        <ChevronDown
                          size={16}
                          style={{
                            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                            transition: 'transform var(--transition)',
                            flexShrink: 0,
                          }}
                        />
                      </button>
                      {isOpen && (
                        <p style={{ margin: 0, padding: '0 1rem 0.9rem', fontSize: '0.88rem', color: 'var(--gray-600)' }}>
                          {item.a}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
