const router = require('express').Router();
const { register, login, verifyPassword } = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');

router.post('/register', register);
router.post('/login', login);
router.post('/verify-password', authMiddleware, verifyPassword);

module.exports = router;
