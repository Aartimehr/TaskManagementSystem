const router = require('express').Router();
const { protect } = require('../middleware/authMiddleware');
const meetings = require('../controllers/meetingController');
const huddle = require('../controllers/huddleController');

router.use(protect);
router.get('/', meetings.list);
router.post('/', meetings.create);
router.post('/:id/join', meetings.join);
router.put('/:id/attendance/:userId', meetings.setAttendance);
router.delete('/:id', meetings.remove);
router.post('/:id/huddle/poll', huddle.poll);
router.post('/:id/huddle/signal', huddle.signal);
router.post('/:id/huddle/leave', huddle.leave);

module.exports = router;
