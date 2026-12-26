const router = require('express').Router();
const { protect } = require('../middleware/authMiddleware');
const meetings = require('../controllers/meetingController');

router.use(protect);
router.get('/', meetings.list);
router.post('/', meetings.create);
router.post('/:id/join', meetings.join);
router.put('/:id/attendance/:userId', meetings.setAttendance);
router.delete('/:id', meetings.remove);

module.exports = router;
