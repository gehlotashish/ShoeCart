import nodemailer from 'nodemailer';

const HTML_ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

const DEFAULT_ADMIN_EMAIL = 'gehlotashish5000@gmail.com';

/**
 * Escape HTML special characters in user-supplied order strings.
 */
export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch]);
}

function formatInr(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
}

/**
 * Check whether SMTP credentials are configured for live order emails.
 */
export function isEmailConfigured(env = process.env) {
  return Boolean(String(env.SMTP_USER || '').trim() && String(env.SMTP_PASS || '').trim());
}

/**
 * Build subject, plain-text, and responsive HTML receipt content for customer or shop owner.
 */
function buildOrderReceiptEmail(order, variant = 'customer') {
  const isOwner = variant === 'owner';
  const orderId = String(order.orderId || '');
  const customerName = String(order.customer?.name || 'Customer');
  const customerEmail = String(order.customer?.email || '');
  const customerPhone = String(order.customer?.phone || '');
  const address = String(order.address || '');
  const payment = String(order.payment || 'COD');
  const paymentStatus = String(order.paymentStatus || 'COD');
  const items = Array.isArray(order.items) ? order.items : [];
  const subtotal = Number(order.subtotal || 0);
  const promoDiscount = Number(order.promoDiscount || 0);
  const promoCode = String(order.promoCode || '');
  const deliveryCharge = Number(order.deliveryCharge || 0);
  const total = Number(order.total || 0);

  const subject = isOwner
    ? `New Order Received (${orderId}) — ${formatInr(total)} | ShoeKart`
    : `Order Confirmed (${orderId}) — ShoeKart`;

  const badgeText = isOwner ? 'New Order Received' : 'Order Confirmed';
  const headline = isOwner
    ? `New order from ${customerName} (${formatInr(total)})`
    : `Thank you for your order, ${customerName}!`;

  const textLines = [
    isOwner ? `New ShoeKart Order Received: ${orderId}` : `Hi ${customerName},`,
    '',
    isOwner
      ? `Customer: ${customerName} (${customerEmail})`
      : `Thank you for shopping with ShoeKart! Your order ${orderId} is confirmed.`,
    `Payment: ${payment} (${paymentStatus})`,
    `Shipping Address: ${address}`,
    customerPhone ? `Phone: ${customerPhone}` : null,
    '',
    'ITEMS ORDERED:',
    ...items.map(
      (i) =>
        `- ${i.name} (UK ${i.size}, ${i.color}) x ${i.quantity} = ${formatInr(
          Number(i.price || 0) * Math.max(1, Number(i.quantity) || 1)
        )}`
    ),
    '',
    `Subtotal: ${formatInr(subtotal)}`,
    promoDiscount > 0 ? `Promo (${promoCode || 'DISCOUNT'}): -${formatInr(promoDiscount)}` : null,
    `Delivery: ${deliveryCharge > 0 ? formatInr(deliveryCharge) : 'Free'}`,
    `Grand Total: ${formatInr(total)}`,
    '',
    isOwner ? 'Log in to ShoeKart Admin to manage fulfillment.' : 'Thank you for choosing ShoeKart!',
  ].filter((line) => line !== null);

  const itemRowsHtml = items
    .map((item) => {
      const qty = Math.max(1, Number(item.quantity) || 1);
      const lineTotal = Number(item.price || 0) * qty;
      return `
        <tr>
          <td style="padding:12px 0;border-bottom:1px solid #e3e6ec;font-size:14px;color:#0c0d12;">
            <strong style="display:block;font-size:14px;">${escapeHtml(item.name)}</strong>
            <span style="font-size:12px;color:#525968;">UK ${escapeHtml(item.size)} &middot; ${escapeHtml(item.color)} &times; ${qty}</span>
          </td>
          <td style="padding:12px 0;border-bottom:1px solid #e3e6ec;text-align:right;font-size:14px;font-weight:700;color:#0c0d12;white-space:nowrap;">
            ${escapeHtml(formatInr(lineTotal))}
          </td>
        </tr>
      `;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:24px 12px;background:#f7f8fa;font-family:Inter,Arial,sans-serif;color:#0c0d12;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e3e6ec;border-radius:18px;overflow:hidden;">
      <tr>
        <td style="background:#0c0d12;padding:24px 28px;color:#ffffff;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
            <tr>
              <td style="font-size:20px;font-weight:800;letter-spacing:-0.03em;">
                <span style="display:inline-block;background:#e5ff00;color:#0c0d12;padding:3px 8px;border-radius:6px;font-size:13px;margin-right:8px;">SK</span>
                Shoe<span style="color:#ff4d30;">Kart</span>
              </td>
              <td style="text-align:right;">
                <span style="display:inline-block;background:#e5ff00;color:#0c0d12;font-size:11px;font-weight:800;padding:4px 10px;border-radius:999px;letter-spacing:0.04em;text-transform:uppercase;">
                  ${escapeHtml(badgeText)}
                </span>
              </td>
            </tr>
          </table>
          <h1 style="margin:18px 0 6px;font-size:22px;line-height:1.25;color:#ffffff;">
            ${escapeHtml(headline)}
          </h1>
          <p style="margin:0;font-size:13px;color:#cbd5e1;">
            Order ID: <strong style="color:#e5ff00;">${escapeHtml(orderId)}</strong> &middot; ${escapeHtml(payment)} (${escapeHtml(paymentStatus)})
          </p>
        </td>
      </tr>
      <tr>
        <td style="padding:24px 28px;">
          <h2 style="margin:0 0 10px;font-size:14px;text-transform:uppercase;letter-spacing:0.06em;color:#525968;">
            Order Summary
          </h2>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
            ${itemRowsHtml}
          </table>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:16px;font-size:14px;">
            <tr>
              <td style="padding:4px 0;color:#525968;">Subtotal</td>
              <td style="padding:4px 0;text-align:right;font-weight:600;">${escapeHtml(formatInr(subtotal))}</td>
            </tr>
            ${
              promoDiscount > 0
                ? `<tr>
                    <td style="padding:4px 0;color:#16a34a;font-weight:600;">Promo (${escapeHtml(promoCode || 'DISCOUNT')})</td>
                    <td style="padding:4px 0;text-align:right;color:#16a34a;font-weight:700;">-${escapeHtml(formatInr(promoDiscount))}</td>
                  </tr>`
                : ''
            }
            <tr>
              <td style="padding:4px 0;color:#525968;">Delivery</td>
              <td style="padding:4px 0;text-align:right;font-weight:600;">${deliveryCharge > 0 ? escapeHtml(formatInr(deliveryCharge)) : 'Free'}</td>
            </tr>
            <tr>
              <td style="padding:12px 0 0;border-top:2px solid #0c0d12;font-size:16px;font-weight:800;">Grand Total</td>
              <td style="padding:12px 0 0;border-top:2px solid #0c0d12;text-align:right;font-size:16px;font-weight:800;">${escapeHtml(formatInr(total))}</td>
            </tr>
          </table>

          <div style="margin-top:22px;padding:14px 16px;background:#f7f8fa;border:1px solid #e3e6ec;border-radius:12px;font-size:13px;line-height:1.5;">
            <strong style="display:block;margin-bottom:4px;color:#0c0d12;">${isOwner ? 'Customer &amp; Shipping Details' : 'Shipping Details'}</strong>
            <span style="color:#525968;">
              ${escapeHtml(customerName)} (${escapeHtml(customerEmail)})<br/>
              ${escapeHtml(address)}
              ${customerPhone ? `<br/>Phone: ${escapeHtml(customerPhone)}` : ''}
            </span>
          </div>
        </td>
      </tr>
      <tr>
        <td style="padding:16px 28px;background:#f7f8fa;border-top:1px solid #e3e6ec;font-size:12px;color:#525968;text-align:center;">
          ${isOwner ? 'ShoeKart Store Notification &middot; Reply directly to contact the customer' : '100% Authentic &middot; Free Delivery Above ₹1,999 &middot; 30-Day Easy Returns'}
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return {
    subject,
    text: textLines.join('\n'),
    html,
  };
}

/**
 * Build customer order confirmation email content.
 */
export function buildOrderEmailContent(order) {
  return buildOrderReceiptEmail(order, 'customer');
}

/**
 * Build shop-owner "New Order Received" email content.
 */
export function buildOwnerOrderEmailContent(order) {
  return buildOrderReceiptEmail(order, 'owner');
}

let cachedTransporterKey = '';
let cachedTransporter = null;

function getTransporter(env = process.env) {
  const host = String(env.SMTP_HOST || 'smtp.gmail.com').trim();
  const port = Number(env.SMTP_PORT || 465);
  const user = String(env.SMTP_USER || '').trim();
  const pass = String(env.SMTP_PASS || '').trim();
  const secure = port === 465;
  const key = `${host}:${port}:${user}:${secure}`;

  if (!cachedTransporter || cachedTransporterKey !== key) {
    cachedTransporterKey = key;
    cachedTransporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
    });
  }
  return cachedTransporter;
}

/**
 * Send order confirmation email to the customer AND a dedicated "New Order Received" email to the shop owner.
 * Never throws so order creation always succeeds even if SMTP is unconfigured or offline.
 */
export async function sendOrderConfirmationEmail(order, options = {}) {
  const env = options.env || process.env;
  const timeoutMs = Number(options.timeoutMs ?? 6000);
  const customerEmail = String(order?.customer?.email || '').trim().toLowerCase();

  if (!customerEmail) {
    return { emailSent: false, adminEmailSent: false, mode: 'disabled' };
  }

  if (!options.transport && !isEmailConfigured(env)) {
    return { emailSent: false, adminEmailSent: false, mode: 'disabled' };
  }

  const smtpUser = String(env.SMTP_USER || '').trim();
  const rawFrom = String(env.SMTP_FROM || '').trim();
  const senderAddr = smtpUser || 'orders@shoekart.in';
  const from = rawFrom
    ? rawFrom.includes('@')
      ? rawFrom
      : `${rawFrom} <${senderAddr}>`
    : `ShoeKart <${senderAddr}>`;
  const adminEmail = String(env.ADMIN_NOTIFY_EMAIL || DEFAULT_ADMIN_EMAIL).trim().toLowerCase();

  const customerMsg = buildOrderEmailContent(order);
  const ownerMsg = buildOwnerOrderEmailContent(order);
  const transporter = options.transport || getTransporter(env);

  let timer;
  try {
    const sendTasks = [
      transporter.sendMail({
        from,
        to: customerEmail,
        subject: customerMsg.subject,
        text: customerMsg.text,
        html: customerMsg.html,
      }),
      adminEmail
        ? transporter.sendMail({
            from,
            to: adminEmail,
            replyTo: customerEmail,
            subject: ownerMsg.subject,
            text: ownerMsg.text,
            html: ownerMsg.html,
          })
        : Promise.resolve(null),
    ];

    const results = await Promise.race([
      Promise.allSettled(sendTasks),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('SMTP timeout')), timeoutMs);
      }),
    ]);

    const emailSent = results[0]?.status === 'fulfilled';
    const adminEmailSent = Boolean(adminEmail) && results[1]?.status === 'fulfilled';
    const firstErr =
      results[0]?.status === 'rejected'
        ? results[0].reason?.message
        : results[1]?.status === 'rejected'
          ? results[1].reason?.message
          : null;

    if (firstErr) {
      console.error('[mailer] Partial/failed order email delivery:', firstErr);
    }

    return {
      emailSent,
      adminEmailSent,
      mode: emailSent || adminEmailSent ? 'smtp' : 'failed',
      ...(firstErr && !emailSent ? { error: firstErr } : {}),
    };
  } catch (err) {
    console.error('[mailer] Failed to send order confirmation email:', err.message);
    return { emailSent: false, adminEmailSent: false, mode: 'failed', error: err.message };
  } finally {
    if (timer) clearTimeout(timer);
  }
}
