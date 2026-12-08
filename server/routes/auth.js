const crypto = require('crypto');
const express = require('express');
const nodemailer = require('nodemailer');

const {prisma} = require('../prisma');
const {signToken} = require('../auth');

const router = express.Router();

// shortcut: OTPs live in process memory, so a restart (or a second instance)
// drops pending codes. Move to a DB table or Redis before scaling out.
const otps = new Map();
const OTP_TTL_MS = 5 * 60 * 1000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const normalizeEmail = value =>
  String(value ?? '')
    .trim()
    .toLowerCase();

// Free delivery through Gmail SMTP. Without credentials the code only prints
// to the server console, which keeps local development zero-config.
const mailUser = process.env.GMAIL_USER;
const mailPass = process.env.GMAIL_PASS;
const transporter =
  mailUser && mailPass
    ? nodemailer.createTransport({
        service: 'gmail',
        auth: {user: mailUser, pass: mailPass},
      })
    : null;

async function deliverOtp(email, otp) {
  if (!transporter) {
    console.log(`OTP for ${email}: ${otp} (Gmail credentials not set)`);
    return;
  }
  await transporter.sendMail({
    from: `"Projectile" <${mailUser}>`,
    to: email,
    subject: `Your Projectile code: ${otp}`,
    text: `Your Projectile login code is ${otp}. It expires in 5 minutes.`,
    html: `<p>Your Projectile login code is <strong>${otp}</strong>.</p><p>It expires in 5 minutes.</p>`,
  });
}

router.post('/request-otp', async (req, res, next) => {
  const email = normalizeEmail(req.body?.email);
  if (!EMAIL_RE.test(email)) {
    return res.status(400).json({error: 'Enter a valid email address.'});
  }

  const otp = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  otps.set(email, {otp, expiresAt: Date.now() + OTP_TTL_MS});

  try {
    await deliverOtp(email, otp);
  } catch (error) {
    otps.delete(email);
    return next(error);
  }

  res.json({ok: true});
});

router.post('/verify-otp', async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const otp = String(req.body?.otp ?? '').trim();
  const entry = otps.get(email);

  if (!entry || entry.expiresAt < Date.now() || entry.otp !== otp) {
    return res.status(401).json({error: 'Invalid or expired OTP.'});
  }
  otps.delete(email);

  const user = await prisma.user.upsert({
    where: {email},
    create: {email},
    update: {},
    select: {id: true, email: true, name: true, avatarUrl: true},
  });

  res.json({token: signToken(user), user});
});

module.exports = {router, normalizeEmail};
