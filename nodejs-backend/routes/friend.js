const express = require('express');
const router = express.Router();
const friendController = require('../controllers/friendController'); // Import friendController
const authMiddleware = require('../middleware/authMiddleware'); // ensure logged in

// Send Friend Request
router.post('/send', authMiddleware, friendController.sendRequest);
router.get('/requests', authMiddleware, friendController.getRequests);
router.get('/list', authMiddleware, friendController.getFriendsList);
router.post('/respond', authMiddleware, friendController.respondToRequest);
router.delete('/cancel', authMiddleware, friendController.cancelRequest);
router.delete('/unfriend/:userId', authMiddleware, friendController.unfriendUser);

module.exports = router;
