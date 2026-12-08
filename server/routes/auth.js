const crypto = require('crypto');
const express = require('express');
const nodemailer = require('nodemailer');

const {prisma} = require('../prisma');
const {signToken} = require('../auth');
const {uniqueUsername} = require('../usernames');

const router = express.Router();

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
  const expiresAt = new Date(Date.now() + OTP_TTL_MS);

  try {
    await prisma.otp.upsert({
      where: {email},
      create: {email, code: otp, expiresAt},
      update: {code: otp, expiresAt},
    });
    await deliverOtp(email, otp);
  } catch (error) {
    await prisma.otp.deleteMany({where: {email}});
    return next(error);
  }

  res.json({ok: true});
});

router.post('/verify-otp', async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const otp = String(req.body?.otp ?? '').trim();
  const dbOtp = await prisma.otp.findUnique({where: {email}});
  console.log('Attempting OTP:', otp, 'Expected:', dbOtp?.code);

  if (!dbOtp || dbOtp.code !== otp || dbOtp.expiresAt <= new Date()) {
    return res.status(401).json({error: 'Invalid or expired OTP.'});
  }
  await prisma.otp.deleteMany({where: {email}});

  const existing = await prisma.user.findUnique({
    where: {email},
    select: {id: true, username: true},
  });

  // Accounts that predate usernames get one on their next login.
  const user = existing
    ? await prisma.user.update({
        where: {email},
        data: existing.username
          ? {}
          : {username: await uniqueUsername(prisma, email)},
        select: {
          id: true,
          email: true,
          name: true,
          username: true,
          bio: true,
          avatarUrl: true,
        },
      })
    : await prisma.user.create({
        data: {email, username: await uniqueUsername(prisma, email)},
        select: {
          id: true,
          email: true,
          name: true,
          username: true,
          bio: true,
          avatarUrl: true,
        },
      });

  res.json({token: signToken(user), user});
});

module.exports = {router, normalizeEmail};
