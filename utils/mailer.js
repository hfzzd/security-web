/**
 * Mailer Utility — Password Reset via Email
 * Menggunakan Nodemailer dengan SMTP/Gmail
 */

const nodemailer = require('nodemailer');
const { logger } = require('./logger');

/**
 * Buat transporter email berdasarkan konfigurasi environment
 */
const createTransporter = () => {
  const emailService = process.env.EMAIL_SERVICE || 'gmail';
  const emailUser = process.env.EMAIL_USER;
  const emailPass = process.env.EMAIL_PASSWORD;

  if (!emailUser || !emailPass) {
    logger.warn('Email credentials not configured. Password reset emails will not be sent.');
    return null;
  }

  // Gunakan SMTP langsung jika EMAIL_SMTP_HOST diset
  if (process.env.EMAIL_SMTP_HOST) {
    return nodemailer.createTransport({
      host: process.env.EMAIL_SMTP_HOST,
      port: parseInt(process.env.EMAIL_SMTP_PORT) || 587,
      secure: process.env.EMAIL_SMTP_SECURE === 'true',
      auth: { user: emailUser, pass: emailPass },
      tls: { rejectUnauthorized: process.env.NODE_ENV === 'production' }
    });
  }

  // Fallback ke service preset (Gmail, Outlook, dll)
  return nodemailer.createTransport({
    service: emailService,
    auth: { user: emailUser, pass: emailPass }
  });
};

/**
 * Kirim email reset password
 * @param {string} toEmail - Alamat email tujuan
 * @param {string} resetToken - Token reset (raw, bukan hash)
 * @param {string} userName - Nama user untuk personalisasi
 */
const sendPasswordResetEmail = async (toEmail, resetToken, userName) => {
  const transporter = createTransporter();
  if (!transporter) {
    logger.warn('Email transporter not configured; skipping password reset email.', { toEmail });
    return false;
  }

  const appUrl = process.env.APP_URL || 'http://localhost:5000';
  const resetUrl = `${appUrl}/reset-password?token=${resetToken}`;
  const expiryMinutes = parseInt(process.env.RESET_TOKEN_EXPIRES_MINUTES) || 15;

  const mailOptions = {
    from: `"SampahKita Security" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: '🔐 Reset Password — SampahKita',
    html: `
      <!DOCTYPE html>
      <html lang="id">
      <head><meta charset="UTF-8"></head>
      <body style="font-family: Arial, sans-serif; background: #f5f5f5; padding: 20px;">
        <div style="max-width: 480px; margin: 0 auto; background: #fff; border-radius: 12px; overflow: hidden; border: 1px solid #e0e0e0;">
          <div style="background: #1a7a3c; padding: 24px; text-align: center;">
            <h2 style="color: #fff; margin: 0;">🔐 SampahKita</h2>
            <p style="color: #a8e6bf; margin: 4px 0 0; font-size: 14px;">Security Notification</p>
          </div>
          <div style="padding: 32px;">
            <h3 style="margin: 0 0 12px; color: #333;">Halo, ${userName}!</h3>
            <p style="color: #555; line-height: 1.6;">
              Kami menerima permintaan untuk mereset password akun Anda.
              Klik tombol di bawah ini untuk membuat password baru.
            </p>
            <div style="text-align: center; margin: 28px 0;">
              <a href="${resetUrl}" style="background: #1a7a3c; color: #fff; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 16px; display: inline-block;">
                Reset Password
              </a>
            </div>
            <p style="color: #888; font-size: 13px; line-height: 1.6;">
              ⏰ Link ini hanya berlaku selama <strong>${expiryMinutes} menit</strong>.<br>
              Jika Anda tidak meminta reset password, abaikan email ini.
            </p>
            <div style="background: #fff3cd; border: 1px solid #ffc107; border-radius: 8px; padding: 12px; margin-top: 16px;">
              <p style="margin: 0; font-size: 12px; color: #856404;">
                ⚠️ <strong>Jangan bagikan link ini kepada siapapun.</strong>
                Tim SampahKita tidak akan pernah meminta password Anda.
              </p>
            </div>
          </div>
          <div style="background: #f5f5f5; padding: 16px; text-align: center; font-size: 12px; color: #888;">
            Dikirim otomatis oleh sistem keamanan SampahKita
          </div>
        </div>
      </body>
      </html>
    `,
    text: `Halo ${userName},\n\nKlik link berikut untuk reset password Anda:\n${resetUrl}\n\nLink berlaku ${expiryMinutes} menit.\n\nJika Anda tidak meminta ini, abaikan email ini.`
  };

  try {
    await transporter.sendMail(mailOptions);
    logger.info('Password reset email sent', { to: toEmail });
    return true;
  } catch (err) {
    logger.error('Failed to send password reset email', { error: err.message, to: toEmail });
    return false;
  }
};

/**
 * Kirim email konfirmasi perubahan password
 */
const sendPasswordChangedEmail = async (toEmail, userName) => {
  const transporter = createTransporter();
  if (!transporter) return false;

  const mailOptions = {
    from: `"SampahKita Security" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: '✅ Password Berhasil Diubah — SampahKita',
    html: `
      <!DOCTYPE html>
      <html lang="id">
      <body style="font-family: Arial, sans-serif; background: #f5f5f5; padding: 20px;">
        <div style="max-width: 480px; margin: 0 auto; background: #fff; border-radius: 12px; border: 1px solid #e0e0e0;">
          <div style="background: #1a7a3c; padding: 24px; text-align: center;">
            <h2 style="color: #fff; margin: 0;">✅ SampahKita</h2>
          </div>
          <div style="padding: 32px;">
            <h3 style="margin: 0 0 12px;">Halo, ${userName}!</h3>
            <p style="color: #555; line-height: 1.6;">Password akun Anda telah berhasil diubah pada ${new Date().toLocaleString('id-ID')}.</p>
            <p style="color: #555;">Jika Anda tidak melakukan perubahan ini, segera hubungi admin atau ubah password Anda sekarang.</p>
          </div>
          <div style="background: #f5f5f5; padding: 16px; text-align: center; font-size: 12px; color: #888;">
            SampahKita Security System
          </div>
        </div>
      </body>
      </html>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    return true;
  } catch (err) {
    logger.error('Failed to send password changed email', { error: err.message });
    return false;
  }
};

module.exports = { sendPasswordResetEmail, sendPasswordChangedEmail };
