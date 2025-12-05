import React, { useState, useEffect, useCallback } from "react";
import { FaUserFriends, FaCommentDots, FaCog, FaEdit, FaBell } from "react-icons/fa";
import "../index.css";
import ChatScreen from "./ChatScreen";
import { useNavigate } from "react-router-dom";
import API from '../api';
import NotificationModal from '../componets/NotificationModal'; // Import the new modal component
import { io } from 'socket.io-client'; // Import socket.io-client
import { getImageUrl } from '../utils/imageUtils';
import { createSocketConnection } from '../utils/socketUtils';

export default function MessagingPage() {
  const [activeTab, setActiveTab] = useState("messages");
  // Initialize dark mode from localStorage or default to true
  const [darkMode, setDarkMode] = useState(localStorage.getItem('darkMode') === 'true');
  const [friends, setFriends] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pending, setPending] = useState({ incoming: [], outgoing: [] });
  const [pendingCount, setPendingCount] = useState(0);
  const [unreadCounts, setUnreadCounts] = useState({}); // New state for unread message counts
  const [profilePicture, setProfilePicture] = useState(''); // New state for user's profile picture
  const [about, setAbout] = useState(''); // New state for user's about section
  const [numberOfFriends, setNumberOfFriends] = useState(0); // New state for friends count
  const [isParent, setIsParent] = useState(false); // New state to determine if the user is a parent
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0); // New state for unread notification count
  const [showNotificationModal, setShowNotificationModal] = useState(false); // State to control modal visibility
  const navigate = useNavigate();
  const [socket, setSocket] = useState(null); // State to hold the socket instance
  const [isAdmin, setIsAdmin] = useState(false); // New state for admin status
  const [userName, setUserName] = useState(''); // New state for user's name
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768); // New state for mobile detection

  const token = localStorage.getItem("token");
  const email = localStorage.getItem("email"); // Corrected to "user_id" to match storage

  // Update localStorage when darkMode changes
  useEffect(() => {
    localStorage.setItem('darkMode', darkMode);
  }, [darkMode]);

  // Handle window resize for mobile detection
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleAccept = async (requestId) => {
    try {
      await API.post('/friends/respond', { requestId, action: 'accept' });
      // Refresh data after accepting
      // Since activeTab is a dependency of useEffect, changing it will trigger a refresh.
      // However, it's better to explicitly refresh if staying on the same tab.
      // For now, let's just call the fetch functions directly or refresh the entire page.
      // For immediate visual feedback, a full data refresh is best.
      // Re-fetch friends and pending requests
      refreshMessagingPageData(); // Refresh data without changing tab
    } catch (err) {
      console.error('Error accepting friend request:', err.response?.data || err.message);
    }
  };

  const handleDecline = async (requestId) => {
    try {
      await API.post('/friends/respond', { requestId, action: 'decline' });
      // Re-fetch friends and pending requests
      setActiveTab('messages'); // This will trigger useEffect refresh
    } catch (err) {
      console.error('Error declining friend request:', err.response?.data || err.message);
    }
  };

  const cancelRequest = async (requestId) => {
    try {
      await API.delete('/friends/cancel', { data: { requestId } });
      refreshMessagingPageData(); // Refresh data after canceling
    } catch (err) {
      console.error('Error cancelling friend request:', err.response?.data || err.message);
    }
  };

  const handleProfilePicChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('profilePicture', file);

    try {
      const res = await API.post('/users/profile-picture', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      setProfilePicture(res.data.profilePicture);
      alert('Profile picture updated!');
    } catch (err) {
      console.error('Error uploading profile picture:', err.response?.data || err.message);
      alert(err.response?.data?.msg || 'Failed to upload profile picture.');
    }
  };

  const handleSaveAbout = async () => {
    try {
      await API.put('/users/profile', { about });
      alert('About Me updated!');
    } catch (err) {
      console.error('Error saving about:', err.response?.data || err.message);
      alert(err.response?.data?.msg || 'Failed to save about.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user_id");
    localStorage.removeItem("user_name");
    localStorage.removeItem("email");
    localStorage.removeItem("user_age");
    setProfilePicture(''); // Clear profile picture state
    setAbout(''); // Clear about state
    setNumberOfFriends(0); // Clear friends count
    navigate('/login');
  };

  // Helper to refresh only unread counts
  const refreshUnreadCountsOnly = useCallback(() => {
    if (!token) return;
    API.get('/messages/unread-counts')
      .then(res => {
        setUnreadCounts(res.data);
      })
      .catch(err => {
        console.error('Error fetching unread counts (only):', err);
        setUnreadCounts({});
      });
  }, [token]); // Dependency: token

  // Helper to refresh only unread notifications count
  const refreshNotificationCount = useCallback(() => {
    if (!token || !isParent) return; // Only fetch if user is a parent
    API.get('/notifications/unread-count')
      .then(res => {
        setUnreadNotificationCount(res.data.count);
      })
      .catch(err => {
        console.error('Error fetching unread notification count:', err);
        setUnreadNotificationCount(0);
      });
  }, [token, isParent]);

  // Helper to refresh all data - to be used after accept/decline
  const refreshMessagingPageData = useCallback(() => {
    if (!token) {
      navigate('/login');
      return;
    }
    // Fetch current user's profile for picture and parent status
    API.get('/users/me')
      .then(res => {
        setProfilePicture(res.data.profilePicture || '');
        setAbout(res.data.about || ''); // Set about information
        setNumberOfFriends(res.data.friends ? res.data.friends.length : 0); // Set friends count
        setUserName(res.data.name || ''); // Set user's name
        // Determine if the user is a parent
        const parentStatus = res.data.children && res.data.children.length > 0;
        setIsParent(parentStatus);
        if (parentStatus) {
          refreshNotificationCount(); // Fetch notification count if parent
        }
        // Check if the user is an admin
        if (res.data.role === 'admin') {
          setIsAdmin(true);
        } else {
          setIsAdmin(false);
        }
      })
      .catch(err => {
        console.error('Error fetching user profile:', err);
        setProfilePicture('');
        setIsParent(false);
        setIsAdmin(false); // Set admin status to false on error
        setUnreadNotificationCount(0);
      });

    // Fetch friends list
    API.get('/friends/list')
      .then(res => {
        setFriends(res.data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Error fetching friends in refreshMessagingPageData:', err.response?.data || err.message);
        setError(`Failed to fetch friends: ${err.response?.data?.message || err.message || 'Unknown error'}`);
        setFriends([]);
        setLoading(false);
      });
    API.get('/friends/requests')
      .then(res => {
        const data = res.data;
        if (Array.isArray(data)) { // Backend returns an array of pending requests
            const incomingRequests = data.filter(r => r.to && r.to.email && r.to.email.toString() === email && r.status === 'pending').map(req => ({ id: req._id, from: req.from ? req.from.name : '', email: req.from ? req.from.email : '' }));
            const outgoingRequests = data.filter(r => r.from && r.from.email && r.from.email.toString() === email && r.status === 'pending').map(req => ({ id: req._id, to: req.to ? req.to.name : '', email: req.to ? req.to.email : '' }));
            setPending({ incoming: incomingRequests, outgoing: outgoingRequests });
            setPendingCount(incomingRequests.length);
        } else {
            setPending({ incoming: [], outgoing: [] });
            setPendingCount(0);
        }
      })
      .catch(err => {
        console.error('Error fetching pending requests in refreshMessagingPageData:', err);
        // setError(`Failed to fetch pending requests: ${err.message || 'Unknown error'}`); // Optional: more specific error for requests
        setPending({ incoming: [], outgoing: [] });
        setPendingCount(0);
      });

    // Fetch unread message counts
    API.get('/messages/unread-counts')
      .then(res => {
        setUnreadCounts(res.data);
      })
      .catch(err => {
        console.error('Error fetching unread counts:', err);
        // setError(`Failed to fetch unread counts: ${err.message || 'Unknown error'}`); // Optional: more specific error for unread counts
        setUnreadCounts({});
      });
  }, [token, email, navigate, refreshUnreadCountsOnly, refreshNotificationCount]); // Dependencies: token, email, navigate, refreshUnreadCountsOnly

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }
    // Temporarily comment out to stop continuous reloads for debugging
    refreshMessagingPageData();
  }, [token, activeTab, refreshMessagingPageData]);  // Added activeTab and refreshMessagingPageData to dependency array

  // Listen for new notifications via socket.io
  useEffect(() => {
    if (!token || !isParent) return; // Only connect if user is parent and token exists

    // Ensure socket is only created once
    if (!socket) {
      const newSocket = createSocketConnection();
      setSocket(newSocket);

      newSocket.on('connect', () => {
        const parentId = localStorage.getItem('user_id'); // Adjust how parentId is obtained
        if (parentId) {
          newSocket.emit('joinRoom', parentId);
        }
      });

      newSocket.on('newNotification', (data) => {
        refreshNotificationCount(); // Refresh count when a new notification is received
      });

      newSocket.on('disconnect', () => {
        setSocket(null); // Clear socket state on disconnect
      });

      return () => {
        newSocket.disconnect();
      };
    }
  }, [token, isParent, refreshNotificationCount, socket]); // Depend on token, isParent, refreshNotificationCount, and socket

  const isDark = darkMode;
  const bgColor = isDark ? "#000" : "#fff";
  const textColor = isDark ? "#fff" : "#060E53";
  const secondaryText = isDark ? "#ccc" : "#666";
  const borderColor = isDark ? "#333" : "#ccc";
  const themeColor = "#060E53";

  if (loading) return <div>Loading friends...</div>;
  if (error) return <div style={{ color: 'red' }}>{error}</div>;

  // Mobile: Show full-screen chat when user is selected
  if (isMobile && selectedUser) {
    return (
      <div className="mobile-chat-screen">
        <ChatScreen 
          selectedUser={selectedUser} 
          goBack={() => setSelectedUser(null)} 
          darkMode={darkMode} 
          refreshUnreadCounts={refreshUnreadCountsOnly} 
          refreshMessagingPageData={refreshMessagingPageData} 
        />
      </div>
    );
  }

  return (
    <div
      className={`page-fade-in ${isMobile ? 'messaging-container' : ''}`}
      style={{
        height: "100vh",
        width: "100vw",
        backgroundColor: bgColor,
        color: textColor,
        display: "flex", // Use flexbox for side-by-side layout
        flexDirection: isMobile ? "column" : "row",
        overflow: "hidden", // Prevent scrolling on main container
        // Removed explicit fontFamily: "'Patrick Hand', cursive", relying on global CSS
      }}
    >
      {/* Left Panel (MessagingPage content) */}
      <div className={isMobile ? 'messaging-left-panel' : ''} style={{ 
        width: isMobile ? "100%" : "30%", 
        height: isMobile ? "100vh" : "100vh",
        borderRight: isMobile ? "none" : `1px solid ${borderColor}`, 
        display: "flex", 
        flexDirection: "column",
        overflow: "hidden" // Prevent overflow
      }}>
        {/* Top bar with Dark/Light Mode Toggle and Bell Icon */}
        <div style={{ padding: "0.5rem 1rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <button
            onClick={() => setDarkMode(!darkMode)}
            style={{
              background: "transparent",
              border: "none",
              fontSize: "1.4rem",
              cursor: "pointer",
              color: textColor,
            }}
          >
            {darkMode ? "\u2600\ufe0f" : "\ud83c\udf19"}
          </button>
          {isParent && (
            <div style={{ position: 'relative', cursor: 'pointer' }}>
              <FaBell 
                size={22} 
                color={textColor} 
                onClick={() => setShowNotificationModal(true)}
              />
              {unreadNotificationCount > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: '-8px',
                    right: '-8px',
                    background: 'red',
                    color: 'white',
                    borderRadius: '50%',
                    padding: '2px 6px',
                    fontSize: '0.7rem',
                    lineHeight: '1',
                  }}
                >
                  {unreadNotificationCount}
                </span>
              )}
            </div>
          )}
        </div>
        {activeTab !== 'settings' && (
          <h2 style={{ textAlign: "center", marginBottom: "0.5rem" }}>Messages</h2>
        )}
        {/* Tabs */}
        {activeTab !== 'settings' && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem', marginBottom: '1rem' }}>
            <button onClick={() => setActiveTab('messages')} style={navBtnStyle(activeTab === 'messages', isMobile)} className={isMobile ? 'mobile-touch-target' : ''}>Chats</button>
            <button onClick={() => setActiveTab('requests')} style={navBtnStyle(activeTab === 'requests', isMobile)} className={isMobile ? 'mobile-touch-target' : ''}>
              Friend Requests {pendingCount > 0 && <span style={{ background: 'red', color: 'white', borderRadius: '50%', padding: '0 8px', marginLeft: 4 }}>{pendingCount}</span>}
            </button>
          </div>
        )}
        {/* Main Content for Left Panel */}
        {activeTab === 'messages' ? (
          <div style={{ flex: 1, overflowY: "auto", padding: "1rem", paddingBottom: isMobile ? "1rem" : "4rem" }}>
            {friends.length === 0 ? (
              <div style={{ textAlign: 'center', marginTop: '2rem' }}>
                <p>You have no friends yet.</p>
                <button onClick={() => navigate('/add-friends')} style={{ background: themeColor, color: 'white', border: 'none', borderRadius: '8px', padding: '0.7rem 1.5rem', cursor: 'pointer' }}>Add Friends</button>
              </div>
            ) : (
              friends
                .sort((a, b) => {
                  const aHasUnread = unreadCounts[a._id] > 0;
                  const bHasUnread = unreadCounts[b._id] > 0;

                  // Primary sort: unread messages first
                  if (aHasUnread && !bHasUnread) return -1;
                  if (!aHasUnread && bHasUnread) return 1;

                  // Secondary sort: by lastMessageAt (most recent first)
                  const dateA = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
                  const dateB = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
                  return dateB - dateA;
                })
                .map(friend => (
                  <div
                    key={friend._id} // Use friend._id as key
                    className={isMobile ? 'mobile-touch-target' : ''}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      borderBottom: "1px solid #333",
                      padding: isMobile ? "0.8rem 0" : "1rem 0",
                      cursor: "pointer",
                      minHeight: isMobile ? "50px" : "auto",
                    }}
                    onClick={() => setSelectedUser(friend)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexGrow: 1 }}>
                      {friend.profilePicture ? (
                        <img
                          src={getImageUrl(friend.profilePicture)}
                          alt="Profile"
                          style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }}
                        />
                      ) : (
                        <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: secondaryText, display: 'flex', justifyContent: 'center', alignItems: 'center', color: textColor, fontSize: '0.7rem' }}>
                          No Img
                        </div>
                      )}
                      <h3 style={{ margin: 0, color: textColor }}>{friend.name}</h3>
                    </div>
                    {unreadCounts[friend._id] > 0 && (
                      <span
                        style={{
                          background: 'red',
                          color: 'white',
                          borderRadius: '50%',
                          width: '24px', // Fixed width
                          height: '24px', // Fixed height
                          display: 'flex',
                          justifyContent: 'center',
                          alignItems: 'center',
                          marginLeft: 'auto', // Pushes it to the right
                          fontSize: '0.8rem',
                        }}
                      >
                        {unreadCounts[friend._id]}
                      </span>
                    )}
                  </div>
                ))
            )}
          </div>
        ) : activeTab === 'requests' ? (
          <div style={{ flex: 1, overflowY: "auto", padding: "1rem", paddingBottom: isMobile ? "1rem" : "4rem" }}>
            <h3>Incoming Requests</h3>
            {pending.incoming && pending.incoming.length === 0 && <div>No incoming requests.</div>}
            {pending.incoming && pending.incoming.map(req => (
              <div key={req.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <span>{req.from}</span>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button onClick={() => handleAccept(req.id)} style={{ background: 'green', color: 'white', border: 'none', borderRadius: '6px', padding: '0.4rem 0.8rem', cursor: 'pointer' }}>Accept</button>
                  <button onClick={() => handleDecline(req.id)} style={{ background: '#aaa', color: 'white', border: 'none', borderRadius: '6px', padding: '0.4rem 0.8rem', cursor: 'pointer' }}>Decline</button>
                </div>
              </div>
            ))}
            <h3 style={{ marginTop: '2rem' }}>Outgoing Requests</h3>
            {pending.outgoing && pending.outgoing.length === 0 && <div>No outgoing requests.</div>}
            {pending.outgoing && pending.outgoing.map(req => (
              <div key={req.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', padding: '0.5rem', border: `1px solid ${borderColor}`, borderRadius: '8px' }}>
                <span>{req.to}</span>
                <button onClick={() => cancelRequest(req.id)} style={{ background: '#dc3545', color: 'white', border: 'none', borderRadius: '6px', padding: '0.4rem 0.8rem', cursor: 'pointer' }}>Cancel Request</button>
              </div>
            ))}
          </div>
        ) : activeTab === 'settings' ? (
          <div style={{ flex: 1, overflowY: "auto", padding: "1rem", paddingBottom: isMobile ? "1rem" : "4rem", display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem" }}>
            <h3>Settings</h3>
            <div style={{ textAlign: "center", width: "100%" }}>
              {profilePicture ? (
                <img
                  src={getImageUrl(profilePicture)}
                  alt="Profile"
                  style={{ width: '150px', height: '150px', borderRadius: '50%', objectFit: 'cover', marginBottom: '1rem', display: 'block', margin: '0 auto' }}
                />
              ) : (
                <div style={{ width: '150px', height: '150px', borderRadius: '50%', backgroundColor: secondaryText, display: 'flex', justifyContent: 'center', alignItems: 'center', color: textColor, fontSize: '1rem', marginBottom: '1rem', margin: '0 auto' }}>
                  No Image
                </div>
              )}
              <input type="file" id="profilePicUpload" style={{ display: 'none' }} onChange={handleProfilePicChange} accept="image/*" />
              <button
                onClick={() => document.getElementById('profilePicUpload').click()}
                style={{
                  background: themeColor,
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '0.7rem 1.5rem',
                  cursor: 'pointer',
                  margin: '0 auto', // Center the button
                  display: 'block',
                }}
              >
                Upload Profile Picture
              </button>
            </div>
            {userName && <h3 style={{ textAlign: 'center', marginTop: '1rem', color: textColor }}>{userName}</h3>}

            {/* Number of Friends */}
            <div style={{ marginTop: '2rem', fontSize: '1.2rem', color: textColor, textAlign: 'center', width: '100%' }}>
              Friends: {numberOfFriends}
            </div>

            {/* About Section */}
            <div style={{ width: '100%', maxWidth: '400px', marginTop: '2rem', textAlign: 'center' }}>
              <h4 style={{ marginBottom: '0.8rem', color: textColor, fontSize: '1.5rem' }}>About Me</h4>
              <textarea
                value={about}
                onChange={(e) => setAbout(e.target.value)}
                style={{
                  width: '100%',
                  minHeight: '120px',
                  padding: '0.8rem',
                  borderRadius: '8px',
                  border: `1px solid ${borderColor}`,
                  backgroundColor: isDark ? '#333' : '#f8f8f8',
                  color: textColor,
                  resize: 'vertical',
                  fontSize: '1.1rem',
                }}
              ></textarea>
              <button
                onClick={handleSaveAbout}
                style={{
                  background: themeColor,
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '0.6rem 1.2rem',
                  cursor: 'pointer',
                  marginTop: '0.8rem',
                }}
              >
                Save About
              </button>
            </div>

            {/* Logout Button */}
            <button
              onClick={handleLogout}
              style={{
                marginTop: '3rem',
                background: '#dc3545',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                padding: '1rem 2.5rem',
                cursor: 'pointer',
                fontSize: '1.2rem',
              }}
            >
              Logout
            </button>
          </div>
        ) : null}

        {/* Bottom Navigation for Left Panel */}
        <div
          style={{
            backgroundColor: themeColor,
            display: "flex",
            justifyContent: "space-around",
            padding: isMobile ? "0.8rem 0" : "1rem 0",
            borderTop: `1px solid ${borderColor}`,
            width: "100%",
            flexShrink: 0, // Prevent shrinking
            minHeight: isMobile ? "60px" : "auto"
          }}
        >
          <button onClick={() => setActiveTab("messages")} style={navBtnStyle(activeTab === "messages", isMobile)} className={isMobile ? 'mobile-touch-target' : ''}> <FaCommentDots size={22} /> </button>
          <button onClick={() => navigate('/add-friends')} style={navBtnStyle(activeTab === "friends", isMobile)} className={isMobile ? 'mobile-touch-target' : ''}> <FaUserFriends size={22} /> </button>
          <button onClick={() => setActiveTab("settings")} style={navBtnStyle(activeTab === "settings", isMobile)} className={isMobile ? 'mobile-touch-target' : ''}> <FaCog size={22} /> </button>
        </div>
      </div>

      {/* Right Panel (ChatScreen) - Hidden on mobile */}
      {!isMobile && (
        <div style={{ width: "70%" }}>
          <ChatScreen selectedUser={selectedUser} goBack={() => setSelectedUser(null)} darkMode={darkMode} refreshUnreadCounts={refreshUnreadCountsOnly} refreshMessagingPageData={refreshMessagingPageData} />
        </div>
      )}
      {showNotificationModal && (
        <NotificationModal
          onClose={() => setShowNotificationModal(false)}
          darkMode={darkMode}
          refreshNotificationCount={refreshNotificationCount}
        />
      )}
    </div>
  );
}

function navBtnStyle(active, isMobile = false) {
  return {
    background: "transparent",
    border: "none",
    color: active ? "white" : "#aaa",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    fontSize: "0.8rem",
    cursor: "pointer",
    minHeight: isMobile ? "44px" : "auto",
    minWidth: isMobile ? "44px" : "auto",
    padding: isMobile ? "0.5rem" : "0",
  };
}
