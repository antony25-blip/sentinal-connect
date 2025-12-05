const express = require('express');
const userController = require('../controllers/userController'); // Import the entire userController
const authMiddleware = require('../middleware/authMiddleware'); // ensure logged in

const router = express.Router();

// Update user profile
router.put('/profile', authMiddleware, userController.updateProfile);

// Get current user profile
router.get('/me', authMiddleware, userController.getMe);

// Upload profile picture
router.post('/profile-picture', authMiddleware, userController.uploadProfilePicture);

// Get all users
router.get('/', authMiddleware, userController.getAllUsers);

// Search users by query param ?q=...
router.get('/search', authMiddleware, userController.searchUsers);

// Get children of the authenticated user
router.get('/children', authMiddleware, userController.getChildren);

// Report a user
router.post('/report/:userId', authMiddleware, userController.reportUser);

// Health check for users route
router.get('/health', (req, res) => {
  res.json({ ok: true, route: 'users' });
});

module.exports = router;
