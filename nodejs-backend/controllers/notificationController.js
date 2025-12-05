const Notification = require('../models/Notification');
const User = require('../models/User');

exports.getNotifications = async (req, res) => {
  try {
    const parentId = req.user.id;
    const notifications = await Notification.find({ parentId }).populate('childId', 'name').populate('messageId').sort({ createdAt: -1 });
    res.json(notifications);
  } catch (error) {
    console.error('Error fetching notifications:', error.message);
    res.status(500).json({ msg: 'Server error' });
  }
};

exports.markNotificationsAsRead = async (req, res) => {
  try {
    const parentId = req.user.id;
    const { notificationIds } = req.body;

    if (!notificationIds || !Array.isArray(notificationIds) || notificationIds.length === 0) {
      return res.status(400).json({ msg: 'Notification IDs are required' });
    }

    await Notification.updateMany(
      { _id: { $in: notificationIds }, parentId },
      { $set: { read: true } }
    );

    res.json({ msg: 'Notifications marked as read' });
  } catch (error) {
    console.error('Error marking notifications as read:', error.message);
    res.status(500).json({ msg: 'Server error' });
  }
};

exports.getUnreadNotificationsCount = async (req, res) => {
  try {
    const parentId = req.user.id;
    const count = await Notification.countDocuments({ parentId, read: false });
    res.json({ count });
  } catch (error) {
    console.error('Error fetching unread notifications count:', error.message);
    res.status(500).json({ msg: 'Server error' });
  }
};
