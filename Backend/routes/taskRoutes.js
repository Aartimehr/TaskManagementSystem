const router = require('express').Router();
const { protect } = require('../middleware/authMiddleware');
const tasks = require('../controllers/taskController');

router.use(protect);
router.get('/', tasks.list);
router.post('/', tasks.create);
router.put('/:id', tasks.setStatus);
router.delete('/:id', tasks.remove);

module.exports = router;
