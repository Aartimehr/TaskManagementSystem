const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const { protect } = require('../middleware/authMiddleware');
const team = require('../controllers/teamController');

// Stops the invite emails being used to spam people.
const invites = rateLimit({ windowMs: 60 * 60 * 1000, limit: 30, message: { message: 'Too many invites. Try again later.' } });

router.use(protect);
router.get('/', team.list);
router.post('/', invites, team.add);
router.post('/accept', team.accept);
router.post('/:id/invite', invites, team.resend);
router.delete('/:id', team.remove);

module.exports = router;
