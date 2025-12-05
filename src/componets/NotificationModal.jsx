import React, { useEffect, useState } from 'react';
import API from '../api';

const NotificationModal = ({ onClose, darkMode, refreshNotificationCount }) => {
  const [notifications, setNotifications] = useState([]);
  const isDark = darkMode;
  const bgColor = isDark ? "#333" : "#f8f8f8";
  const textColor = isDark ? "#fff" : "#060E53";
  const borderColor = isDark ? "#555" : "#ddd";

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const res = await API.get('/notifications/parent');
        setNotifications(res.data.filter(n => !n.read)); // Only show unread notifications initially
      } catch (err) {
        console.error('Error fetching notifications:', err.response?.data || err.message);
      }
    };
    fetchNotifications();
  }, []);

  const handleClose = async () => {
    try {
      const unreadNotificationIds = notifications.map(n => n._id);
      if (unreadNotificationIds.length > 0) {
        await API.post('/notifications/mark-read', { notificationIds: unreadNotificationIds });
        refreshNotificationCount(); // Refresh the count on the bell icon
      }
    } catch (err) {
      console.error('Error marking notifications as read:', err.response?.data || err.message);
    } finally {
      onClose(); // Close the modal regardless of marking as read success
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(80, 80, 80, 0.5)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1000,
      }}
      onClick={handleClose} // Close modal when clicking outside
    >
      <div
        style={{
          backgroundColor: bgColor,
          padding: '20px',
          borderRadius: '8px',
          width: '90%',
          maxWidth: '500px',
          maxHeight: '80vh',
          overflowY: 'auto',
          boxShadow: '0 4px 8px rgba(0, 0, 0, 0.1)',
          color: textColor,
          border: `1px solid ${borderColor}`,
        }}
        onClick={(e) => e.stopPropagation()} // Prevent click inside from closing modal
      >
        <h2 style={{ color: textColor, marginBottom: '15px' }}>Notifications</h2>
        {notifications.length === 0 ? (
          <p>No new notifications.</p>
        ) : (
          notifications.map((notification) => (
            <div
              key={notification._id}
              style={{
                padding: '10px',
                marginBottom: '10px',
                border: `1px solid ${borderColor}`,
                borderRadius: '5px',
                backgroundColor: isDark ? '#444' : '#eee',
              }}
            >
              {notification.type === 'child_sent_hate' ? (
                <p style={{ margin: 0 }}>
                  <strong style={{ color: 'red' }}>Warning:</strong> Your child ({notification.senderName}) sent a hate message: "{notification.messageContent}" to {notification.receiverName}.
                </p>
              ) : (
                <p style={{ margin: 0 }}>
                  <strong style={{ color: 'red' }}>Warning:</strong> Your child ({notification.receiverName}) has been cyberbullied by {notification.senderName}. Message: "{notification.messageContent}".
                </p>
              )}
            </div>
          ))
        )}
        <button
          onClick={handleClose}
          style={{
            marginTop: '20px',
            padding: '10px 15px',
            backgroundColor: '#060E53',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer',
          }}
        >
          Close
        </button>
      </div>
    </div>
  );
};

export default NotificationModal;
