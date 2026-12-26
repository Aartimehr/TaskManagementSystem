const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const { register, login } = require('../controllers/authController');

// Slows down password guessing.
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.AUTH_RATE_LIMIT) || 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please try again in a few minutes.' },
});

router.post('/register', limiter, register);
router.post('/login', limiter, login);

module.exports = router;
