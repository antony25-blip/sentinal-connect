const express = require('express');
const { sendMessage, getMessages, markAsRead, getUnreadCounts } = require('../controllers/messageController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/send', authMiddleware, sendMessage);
router.post('/mark-as-read', authMiddleware, markAsRead); // New route to mark messages as read
router.get('/unread-counts', authMiddleware, getUnreadCounts); // New route to get unread message counts
router.get('/:userId', authMiddleware, getMessages);

module.exports = router;
