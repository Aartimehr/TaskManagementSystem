const router = require('express').Router();
const { protect } = require('../middleware/authMiddleware');
const tasks = require('../controllers/taskController');

router.use(protect);
router.get('/', tasks.list);
router.post('/', tasks.create);
router.put('/:id', tasks.update);
router.post('/:id/timer', tasks.timer);
router.delete('/:id', tasks.remove);

module.exports = router;
