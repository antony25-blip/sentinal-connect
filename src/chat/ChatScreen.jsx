import React, { useState, useEffect, useRef } from "react";
import { FaArrowLeft, FaMicrophone, FaPen } from "react-icons/fa";
import { extractFirstUrl } from "../utils/phishing";
import API from '../api';
import UserProfileModal from './UserProfileModal'; // Import the new modal component
import EmojiPicker from 'emoji-picker-react'; // Import EmojiPicker
import { MdEmojiEmotions } from "react-icons/md"; // Import emoji icon
import PasswordVerificationModal from '../componets/PasswordVerificationModal';
import { io } from 'socket.io-client'; // Import socket.io-client
import { getImageUrl } from '../utils/imageUtils';
import { createSocketConnection } from '../utils/socketUtils';

export default function ChatScreen({ selectedUser, goBack, darkMode, refreshUnreadCounts, refreshMessagingPageData }) {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const messagesEndRef = useRef(null); // Create a ref for the end of messages
  const [isListening, setIsListening] = useState(false); // New state for voice input
  const [showProfileModal, setShowProfileModal] = useState(false); // State for profile modal
  const [showEmojiPicker, setShowEmojiPicker] = useState(false); // State for emoji picker visibility
  const token = localStorage.getItem("token");

  // Fetch conversation history
  useEffect(() => {
    if (!selectedUser || !token) {
      return;
    }
    setLoading(true);
    API.get(`/messages/${selectedUser._id}`)
      .then(res => {
        const data = res.data;
        if (Array.isArray(data)) {
          setMessages(data);
        }
        else setError(data.error || "Failed to fetch messages.");
        setLoading(false);
      })
      .catch(err => {
        console.error('ChatScreen: Error fetching messages:', err.response?.data || err.message);
        setError("Failed to fetch messages.");
        setLoading(false);
      });

    // Mark messages as read when opening a chat
    API.post('/messages/mark-as-read', { otherUserId: selectedUser._id })
      .then(() => {
        if (refreshUnreadCounts) {
          refreshUnreadCounts(); // Call to refresh unread counts in MessagingPage
        }
      })
      .catch(err => {
        console.error('Error marking messages as read:', err.response?.data || err.message);
      });

    // Socket.IO setup
    const socket = createSocketConnection(); // Connect to your backend Socket.IO server
    const userId = localStorage.getItem('user_id');
    if (userId) {
      socket.emit('joinRoom', userId);
    }

    socket.on('newMessage', (newMessage) => {
      console.log('Received new message via socket:', newMessage);
      console.log('Current selectedUser._id:', selectedUser._id);
      console.log('Current userId:', userId);
      
      // Check if the new message belongs to the currently selected chat
      if (
        (newMessage.sender === selectedUser._id && newMessage.receiver === userId) ||
        (newMessage.receiver === selectedUser._id && newMessage.sender === userId)
      ) {
        console.log('Message matches current chat, adding to messages');
        setMessages(prevMessages => [...prevMessages, newMessage]);
        // Optionally, mark as read if it's a message from the other user
        if (newMessage.sender === selectedUser._id && refreshUnreadCounts) {
          refreshUnreadCounts();
        }
      } else {
        console.log('Message does not match current chat, ignoring');
      }
    });

    socket.on('disconnect', () => {
      // Socket disconnected - handled silently
    });

    socket.on('connect', () => {
      // Socket connected - handled silently
    });

    // Cleanup function for socket
    return () => {
      socket.disconnect();
    };

  }, [selectedUser, token, refreshUnreadCounts]); // Added refreshUnreadCounts to dependency array

  // Scroll to bottom when messages change
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  // Check URL in draft
  const urlInDraft = extractFirstUrl(draft);

  const [isVerificationModalOpen, setIsVerificationModalOpen] = useState(false);
  const [linkToVerify, setLinkToVerify] = useState('');

  const handleLinkClick = (e, url) => {
    if (e.metaKey || e.ctrlKey) {
      return; // Allow cmd/ctrl + click to open in new tab without interception
    }
    // Let URLs open normally
  };

  const handlePasswordVerify = async (password) => {
    try {
      const response = await API.post('/auth/verify-password', { password });
      if (response.status === 200) {
        // Password verified, decide what to do with the link
        // For now, we'll just close the modal and not navigate
        // In a real scenario, you might have a backend flag for trusted links or further logic
        alert('Account verified. Link navigation blocked for security.');
        return true; // Indicate successful verification
      } else {
        return false; // Indicate unsuccessful verification
      }
    } catch (error) {
      console.error('Error verifying password:', error);
      return false; // Indicate unsuccessful verification due to error
    }
  };

  const handleSend = async () => {
    if (!draft.trim()) return;
    try {
      console.log('Sending message:', { receiver: selectedUser._id, content: draft });
      const res = await API.post('/messages/send', {
        receiver: selectedUser._id,
        content: draft,
      });
      console.log('Message send response:', res.data);
      if (!res.data) throw new Error("Failed to send message");
      // Optimistically add message - removed as socket will handle it
      // setMessages(prev => [
      //   ...prev,
      //   {
      //     id: Date.now(),
      //     sender_id: localStorage.getItem("user_id"),
      //     receiver_id: selectedUser._id,
      //     content: draft,
      //     timestamp: new Date().toISOString(),
      //     sender_email: localStorage.getItem("email"),
      //   },
      // ]);
      setDraft("");
    } catch (err) {
      console.error('Error sending message:', err);
      setError(err.message);
    }
  };

  const handleVoiceInput = () => {
    // Check for Web Speech API support (both webkit and standard)
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      alert("Your browser does not support Web Speech API. Please use Chrome, Safari, or Edge.");
      return;
    }

    // Check if we're on HTTPS or localhost
    const isSecure = window.location.protocol === 'https:' || window.location.hostname === 'localhost';
    if (!isSecure) {
      alert("Voice input requires HTTPS or localhost. For mobile access, please use HTTPS or access via localhost on the same network.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
      console.log('Voice recognition started');
    };

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      console.log('Voice transcript:', transcript);
      setDraft(prevDraft => prevDraft + (prevDraft ? " " : "") + transcript);
    };

    recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      setIsListening(false);
      
      // Handle specific error cases
      if (event.error === 'not-allowed') {
        alert('Microphone permission denied. Please:\n1. Allow microphone access in your browser settings\n2. Make sure you\'re using HTTPS or localhost\n3. Try refreshing the page and allowing permissions again.');
      } else if (event.error === 'no-speech') {
        alert('No speech detected. Please try again.');
      } else if (event.error === 'network') {
        alert('Network error. Please check your internet connection.');
      } else if (event.error === 'service-not-allowed') {
        alert('Voice service not allowed. Please check your browser settings and ensure microphone access is enabled.');
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      console.log('Voice recognition ended');
    };

    // Handle permission and start/stop
    if (isListening) {
      recognition.stop();
    } else {
      // For mobile devices, we need to handle permissions differently
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        // Request microphone permission first
        navigator.mediaDevices.getUserMedia({ audio: true })
          .then(() => {
            recognition.start();
          })
          .catch((error) => {
            console.error('Microphone permission error:', error);
            alert('Microphone permission is required for voice input. Please allow microphone access in your browser settings.');
          });
      } else {
        // Fallback for older browsers or direct start
        try {
          recognition.start();
        } catch (error) {
          console.error('Recognition start error:', error);
          alert('Unable to start voice recognition. Please ensure microphone access is allowed.');
        }
      }
    }
  };

  if (!selectedUser) {
    return (
      <div style={{
        height: "100vh",
        width: "100%",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: darkMode ? "#000" : "#fff",
        color: darkMode ? "#fff" : "#060E53",
        fontSize: "1.5rem"
      }}>
        Select a user to chat with
      </div>
    );
  }

  if (loading) return <div style={{ 
    height: "100vh",
    width: "100%",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: darkMode ? "#000" : "#fff",
    color: darkMode ? "#fff" : "#060E53",
    fontSize: "1.5rem"
  }}>Loading conversation...</div>;
  if (error) return <div style={{ color: 'red' }}>{error}</div>;

  const isDark = darkMode;
  const bgColor = isDark ? "#000" : "#fff";
  const textColor = isDark ? "#fff" : "#060E53";
  const borderColor = isDark ? "#333" : "#ddd";
  const chatBubbleMe = isDark ? "#060E53" : "#060E53";
  const chatBubbleOther = isDark ? "#333" : "#eee";
  const chatTextMe = "white";
  const chatTextOther = isDark ? "white" : "black";
  const inputBg = isDark ? "#222" : "#fff";
  const inputBorder = isDark ? "#555" : "#ccc";
  const iconColor = isDark ? "#aaa" : "#060E53";
  const sendBtnBg = "#060E53";
  const sendBtnText = "white";
  const secondaryText = isDark ? "#aaa" : "#888";

  return (
    <div
      className="page-fade-in"
      style={{
        height: "100vh",
        width: "100%", // Changed from 100vw to 100% to fit parent div
        backgroundColor: bgColor,
        color: textColor,
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Top Bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          padding: "1rem",
          borderBottom: `1px solid ${borderColor}`,
          backgroundColor: bgColor,
        }}
      >
        <FaArrowLeft
          onClick={goBack}
          style={{ cursor: "pointer", marginRight: "1rem", color: textColor }}
        />
        <div onClick={() => setShowProfileModal(true)} style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', gap: '0.5rem' }}>
          {selectedUser?.profilePicture ? (
            <img
              src={getImageUrl(selectedUser.profilePicture)}
              alt="Profile"
              style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }}
            />
          ) : (
            <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: secondaryText, display: 'flex', justifyContent: 'center', alignItems: 'center', color: textColor, fontSize: '0.6rem' }}>
              No Img
            </div>
          )}
          <h3 style={{ margin: 0, color: textColor }}>{selectedUser?.name || "Chat"}</h3> {/* Display selected user's name */}
        </div>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, padding: "1rem", overflowY: "auto" }}>
        {messages.length === 0 ? (
          <div style={{ color: secondaryText, textAlign: 'center', marginTop: '2rem' }}>No messages yet. Say hi!</div>
        ) : (
          messages.map((msg, index) => {
            const url = extractFirstUrl(msg.content);
            let textContent = msg.content; // Initialize textContent with the full message content
            let isUrlOnlyContent = false; // New flag to check if content is just a URL

            if (url) {
                if (msg.content.trim() === url.trim()) {
                    isUrlOnlyContent = true; // Content is solely the URL
                    textContent = ""; // Don't display the raw content
                } else {
                    // Remove the URL from textContent so it's not displayed twice
                    textContent = msg.content.replace(url, '').trim();
                }
            }
            const currentUserEmail = localStorage.getItem("email");
            const messageSenderEmail = msg.sender_email;
            const isMe = messageSenderEmail === currentUserEmail;
            return (
              <div
                key={msg.id || index}
                style={{
                  display: "flex",
                  justifyContent: isMe ? "flex-end" : "flex-start",
                  marginBottom: "1rem",
                  position: "relative",
                }}
              >
                <div
                  style={{
                    backgroundColor: isMe ? chatBubbleMe : chatBubbleOther,
                    color: isMe ? chatTextMe : chatTextOther,
                    padding: "0.6rem 1rem",
                    borderRadius: "16px",
                    maxWidth: "70%",
                  }}
                >
                  {textContent && textContent.length > 0 && <p style={{ margin: 0 }}>{textContent}</p>} {/* Display textContent if it exists and is not empty */}
                  {url && (
                    <div
                      style={{
                        marginTop: (textContent && textContent.length > 0) ? "4px" : "0px", // Adjust margin if there's preceding text content
                        backgroundColor: isDark ? "#555" : "#f0f0f0",
                        color: isDark ? "#eee" : "#333",
                        padding: "4px 8px",
                        borderRadius: "8px",
                        fontSize: "0.7rem",
                        wordBreak: "break-all",
                      }}
                    >
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: isDark ? "#eee" : "#333" }}
                        onClick={(e) => handleLinkClick(e, url)}
                      >
                        {url}
                      </a>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} /> {/* Element to scroll into view */}
      </div>


      {/* Input Bar */}
      <div
        style={{
          padding: "0.8rem 1rem",
          display: "flex",
          alignItems: "center",
          borderTop: `1px solid ${borderColor}`,
          backgroundColor: bgColor,
        }}
      >
        <button
          className="emoji-button"
          onClick={() => setShowEmojiPicker(prev => !prev)}
          style={{
            backgroundColor: sendBtnBg,
            color: sendBtnText,
            border: "none",
            borderRadius: "50%",
            width: "40px",
            height: "40px",
            minWidth: "40px",
            minHeight: "40px",
            maxWidth: "40px",
            maxHeight: "40px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            transition: "all 0.2s ease",
            padding: "0",
            margin: "0",
            outline: "none",
            WebkitBorderRadius: "50%",
            MozBorderRadius: "50%",
            WebkitTapHighlightColor: "transparent",
            touchAction: "manipulation",
          }}
          title="Emoji picker"
        >
          <MdEmojiEmotions size={18} />
        </button>
        <input
          type="text"
          placeholder="Type a message"
          value={draft}
          onChange={e => setDraft(e.target.value)}
          style={{
            flex: 1,
            margin: "0 1rem",
            padding: "0.6rem 1rem",
            borderRadius: "24px",
            border: `1px solid ${inputBorder}`,
            outline: "none",
            backgroundColor: inputBg,
            color: textColor,
          }}
          onKeyDown={e => {
            if (e.key === "Enter") handleSend();
          }}
        />
        <button
          onClick={handleSend}
          style={{
            marginRight: "0.5rem",
            padding: "10px 16px",
            backgroundColor: sendBtnBg,
            color: sendBtnText,
            border: "none",
            borderRadius: "8px",
            cursor: "pointer",
          }}
        >
          Send
        </button>
        <button
          className="voice-button"
          onClick={handleVoiceInput}
          onTouchStart={(e) => {
            // Prevent default touch behavior that might interfere
            e.preventDefault();
          }}
          style={{
            backgroundColor: isListening ? "red" : sendBtnBg,
            color: sendBtnText,
            border: "none",
            borderRadius: "50%",
            width: "40px",
            height: "40px",
            minWidth: "40px",
            minHeight: "40px",
            maxWidth: "40px",
            maxHeight: "40px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            transition: "all 0.2s ease",
            boxShadow: isListening ? "0 0 10px rgba(255, 0, 0, 0.5)" : "none",
            WebkitTapHighlightColor: "transparent", // Remove mobile tap highlight
            touchAction: "manipulation", // Optimize for touch
            padding: "0", // Remove any default padding
            margin: "0", // Remove any default margin
            outline: "none", // Remove focus outline
            WebkitBorderRadius: "50%", // Webkit specific
            MozBorderRadius: "50%", // Firefox specific
          }}
          title={isListening ? "Stop recording" : "Start voice input"}
        >
          <FaMicrophone size={18} />
        </button>
      </div>

      {showEmojiPicker && (
        <div style={{ position: 'absolute', bottom: '70px', left: '1rem', zIndex: 1000 }}>
          <EmojiPicker onEmojiClick={(emojiObject) => setDraft(prevDraft => prevDraft + emojiObject.emoji)} />
        </div>
      )}

      {/* Render UserProfileModal */}
      {showProfileModal && (
        <UserProfileModal
          user={selectedUser}
          onClose={() => setShowProfileModal(false)}
          darkMode={darkMode}
          onUnfriendSuccess={() => {
            goBack(); // This will clear selectedUser in MessagingPage
            refreshUnreadCounts(); // Also refresh the friend list (indirectly)
            refreshMessagingPageData(); // Refresh data in MessagingPage
          }}
        />
      )}

      <PasswordVerificationModal
        isOpen={isVerificationModalOpen}
        onClose={() => setIsVerificationModalOpen(false)}
        onVerify={handlePasswordVerify}
        darkMode={darkMode} // Pass the darkMode prop here
      />
    </div>
  );
}
