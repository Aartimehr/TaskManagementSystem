const nodemailer = require('nodemailer');

const appUrl = () => (process.env.CLIENT_ORIGIN || 'http://localhost:5173').replace(/\/$/, '');

// Sends email only when SMTP settings exist. Returns whether it was sent.
async function sendMail({ to, subject, text }) {
  if (!process.env.SMTP_HOST) return false;
  try {
    const transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
    });
    await transport.sendMail({ from: process.env.SMTP_FROM || process.env.SMTP_USER, to, subject, text });
    return true;
  } catch (err) {
    console.error('Could not send email:', err.message);
    return false;
  }
}

module.exports = { sendMail, appUrl };
