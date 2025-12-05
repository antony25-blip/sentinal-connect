import React from 'react';
import API from '../api'; // Import API
import { useNavigate } from 'react-router-dom'; // Import useNavigate
import { getImageUrl } from '../utils/imageUtils';

const UserProfileModal = ({ user, onClose, darkMode, onUnfriendSuccess }) => {
  if (!user) return null;

  const navigate = useNavigate();

  const isDark = darkMode;
  const bgColor = isDark ? "#1a1a1a" : "#fff";
  const textColor = isDark ? "#fff" : "#060E53";
  const borderColor = isDark ? "#444" : "#ddd";
  const buttonBg = isDark ? "#060E53" : "#060E53";
  const buttonText = "white";

  const handleUnfriend = async () => {
    if (window.confirm(`Are you sure you want to unfriend ${user.name}?`)) {
      try {
        await API.delete(`/friends/unfriend/${user._id}`);
        alert(`${user.name} has been unfriended.`);
        onClose(); // Close the modal
        if (onUnfriendSuccess) {
          onUnfriendSuccess(); // Call the callback to update parent state
        }
      } catch (error) {
        console.error('Error unfriending user:', error.response?.data || error.message);
        alert(`Failed to unfriend ${user.name}: ${error.response?.data?.message || error.message}`);
      }
    }
  };

  const handleReport = async () => {
    const reason = window.prompt(`Please provide a reason for reporting ${user.name}:`);
    if (reason && reason.trim() !== '') {
      try {
        await API.post(`/users/report/${user._id}`, { reason });
        alert(`${user.name} has been reported successfully.`);
        onClose(); // Close the modal
      } catch (error) {
        console.error('Error reporting user:', error.response?.data || error.message);
        alert(`Failed to report ${user.name}: ${error.response?.data?.message || error.message}`);
      }
    } else if (reason !== null) {
      alert('Report cancelled: A reason is required.');
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 1000,
    }}>
      <div style={{
        backgroundColor: bgColor,
        padding: '2rem',
        borderRadius: '10px',
        width: '90%',
        maxWidth: '450px',
        boxShadow: '0 5px 15px rgba(0, 0, 0, 0.3)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        color: textColor,
        fontFamily: "'Patrick Hand', cursive",
        border: `1px solid ${borderColor}`,
      }}>
        <h2 style={{ marginBottom: '1.5rem', color: textColor }}>{user.name}'s Profile</h2>

        {user.profilePicture ? (
          <img
            src={getImageUrl(user.profilePicture)}
            alt="Profile"
            style={{ width: '120px', height: '120px', borderRadius: '50%', objectFit: 'cover', marginBottom: '1.5rem' }}
          />
        ) : (
          <div style={{
            width: '120px',
            height: '120px',
            borderRadius: '50%',
            backgroundColor: borderColor,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            color: textColor,
            fontSize: '0.9rem',
            marginBottom: '1.5rem',
          }}>
            No Image
          </div>
        )}

        <p style={{ fontSize: '1.1rem', marginBottom: '0.8rem' }}>
          <strong style={{ color: textColor }}>Friends:</strong> {user.friends ? user.friends.length : 0}
        </p>

        <div style={{ width: '100%', textAlign: 'center', marginTop: '1rem' }}>
          <h4 style={{ marginBottom: '0.5rem', color: textColor }}>About</h4>
          <p style={{ border: `1px solid ${borderColor}`, padding: '0.8rem', borderRadius: '8px', minHeight: '60px', textAlign: 'left', backgroundColor: isDark ? '#2c2c2c' : '#f0f0f0', color: textColor }}>
            {user.about || 'No information provided.'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
          <button
            onClick={handleUnfriend}
            style={{
              background: '#dc3545', // Red color for unfriend button
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              padding: '0.8rem 1.5rem',
              cursor: 'pointer',
              fontSize: '1rem',
            }}
          >
            Unfriend
          </button>
          <button
            onClick={handleReport}
            style={{
              background: '#ffc107', // Yellow/Orange color for report button
              color: 'black',
              border: 'none',
              borderRadius: '8px',
              padding: '0.8rem 1.5rem',
              cursor: 'pointer',
              fontSize: '1rem',
            }}
          >
            Report
          </button>
          <button
            onClick={onClose}
            style={{
              background: buttonBg,
              color: buttonText,
              border: 'none',
              borderRadius: '8px',
              padding: '0.8rem 1.5rem',
              cursor: 'pointer',
              fontSize: '1rem',
            }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default UserProfileModal;

