const crypto = require('crypto');
const express = require('express');

const {prisma} = require('../prisma');
const {signToken} = require('../auth');

const router = express.Router();

// shortcut: OTPs live in process memory, so a restart (or a second instance)
// drops pending codes. Move to a DB table or Redis before scaling out.
const otps = new Map();
const OTP_TTL_MS = 5 * 60 * 1000;

const normalizePhone = value =>
  String(value ?? '')
    .replace(/[\s()-]/g, '')
    .trim();

router.post('/request-otp', (req, res) => {
  const phoneNumber = normalizePhone(req.body?.phoneNumber);
  if (phoneNumber.length < 8 || phoneNumber.length > 20) {
    return res.status(400).json({error: 'Enter a valid phone number.'});
  }

  const otp = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  otps.set(phoneNumber, {otp, expiresAt: Date.now() + OTP_TTL_MS});
  // Dev delivery: read the code from this server log.
  console.log(`OTP for ${phoneNumber}: ${otp}`);

  res.json({ok: true});
});

router.post('/verify-otp', async (req, res) => {
  const phoneNumber = normalizePhone(req.body?.phoneNumber);
  const otp = String(req.body?.otp ?? '').trim();
  const entry = otps.get(phoneNumber);

  if (!entry || entry.expiresAt < Date.now() || entry.otp !== otp) {
    return res.status(401).json({error: 'Invalid or expired OTP.'});
  }
  otps.delete(phoneNumber);

  const user = await prisma.user.upsert({
    where: {phoneNumber},
    create: {phoneNumber},
    update: {},
  });

  res.json({token: signToken(user), user});
});

module.exports = {router, normalizePhone};
