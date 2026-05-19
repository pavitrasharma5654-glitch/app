import nodemailer from 'nodemailer';

let transporter;
export function getTransporter() {
  if (transporter) return transporter;
  transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD,
    },
  });
  return transporter;
}

export function brandTemplate({ heading, subheading, rows, footerNote }) {
  const rowsHtml = (rows || []).map(([k, v]) => `
    <tr>
      <td style="padding:10px 14px;border-bottom:1px solid #222;color:#888;font-size:12px;text-transform:uppercase;letter-spacing:2px;width:180px;vertical-align:top;">${k}</td>
      <td style="padding:10px 14px;border-bottom:1px solid #222;color:#fff;font-size:14px;">${String(v || '—').replace(/\n/g, '<br/>')}</td>
    </tr>`).join('');
  return `<!DOCTYPE html><html><body style="margin:0;padding:0;background:#000;font-family:Inter,Arial,sans-serif;">
  <div style="max-width:640px;margin:0 auto;background:#0a0a0a;border:1px solid #1f1f1f;">
    <div style="padding:32px 28px;background:linear-gradient(135deg,#7f1d1d,#dc143c);text-align:center;">
      <div style="color:#fff;font-family:Georgia,serif;font-size:42px;letter-spacing:8px;font-weight:bold;">MØMÉ</div>
      <div style="color:rgba(255,255,255,0.85);font-size:10px;letter-spacing:4px;margin-top:6px;">MOTHER OF MODERN EDUCATION</div>
    </div>
    <div style="padding:36px 28px;">
      <div style="color:#dc143c;font-size:11px;letter-spacing:3px;margin-bottom:12px;">— ${subheading || 'NOTIFICATION'}</div>
      <h1 style="color:#fff;font-family:Georgia,serif;font-size:28px;margin:0 0 24px;">${heading}</h1>
      <table style="width:100%;border-collapse:collapse;background:#0f0f0f;border:1px solid #1f1f1f;border-radius:8px;overflow:hidden;">${rowsHtml}</table>
      ${footerNote ? `<p style="color:#888;font-size:13px;line-height:1.6;margin-top:24px;">${footerNote}</p>` : ''}
    </div>
    <div style="padding:20px;text-align:center;border-top:1px solid #1f1f1f;color:#555;font-size:11px;letter-spacing:2px;">BUILDING FUTURE-READY STUDENTS FOR TOMORROW</div>
  </div></body></html>`;
}

export async function sendEmail({ to, subject, html, replyTo }) {
  try {
    const t = getTransporter();
    const info = await t.sendMail({
      from: `"MØMÉ Platform" <${process.env.GMAIL_USER}>`,
      to,
      subject,
      html,
      replyTo,
    });
    return { ok: true, id: info.messageId };
  } catch (e) {
    console.error('Email send error:', e?.message);
    return { ok: false, error: e?.message };
  }
}
