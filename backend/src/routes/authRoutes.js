const express = require('express');
const router = express.Router();
const { register, login, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { authUploadLimiter } = require('../middleware/rateLimiter');

router.post('/register', authUploadLimiter, register);
router.post('/login', authUploadLimiter, login);
router.get('/me', protect, getMe);

module.exports = router;
