const express = require('express');
const router = express.Router();
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const useSupabase = process.env.NODE_ENV === 'production';
const { saveResponse, getResponsesByForm } = require('../controllers/responseController');

const uploadDir = path.join(__dirname, '..', 'uploads');

if (!useSupabase) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = useSupabase
  ? multer.memoryStorage()
  : multer.diskStorage({
    destination: uploadDir,
    filename: (req, file, callback) => {
      const extension = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, '');
      callback(null, `${crypto.randomBytes(16).toString('hex')}${extension}`);
    }
  });

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  }
});

// 1. POST: Save a new response (WITH FILE UPLOADS)
router.post('/', upload.any(), saveResponse);

// 2. GET: Fetch responses for a specific form
router.get('/:formId', getResponsesByForm);


module.exports = router;