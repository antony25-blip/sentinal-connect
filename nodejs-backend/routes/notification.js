const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const notificationController = require('../controllers/notificationController');

router.get('/parent', authMiddleware, notificationController.getNotifications);
router.post('/mark-read', authMiddleware, notificationController.markNotificationsAsRead);
router.get('/unread-count', authMiddleware, notificationController.getUnreadNotificationsCount);

module.exports = router;
