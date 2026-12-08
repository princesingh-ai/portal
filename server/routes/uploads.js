const fs = require('fs');
const path = require('path');
const express = require('express');
const multer = require('multer');

const {requireAuth} = require('../auth');

const router = express.Router();
router.use(requireAuth);

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(UPLOAD_DIR, {recursive: true});

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.bin';
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: {fileSize: 15 * 1024 * 1024},
  fileFilter: (_req, file, cb) => {
    const allowed = /^(audio|image|video)\//.test(file.mimetype);
    cb(
      allowed ? null : new Error('Only audio, image or video files.'),
      allowed,
    );
  },
});

router.post('/', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({error: 'No file uploaded.'});
  }
  const url = `${req.protocol}://${req.get('host')}/uploads/${
    req.file.filename
  }`;
  res.status(201).json({url});
});

module.exports = router;
