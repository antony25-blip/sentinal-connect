import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { IoMdNotificationsOutline } from "react-icons/io";
import API from './api'; // Assuming your axios instance is exported from api.js
import Home from './Home';
import Register from './componets/Register.jsx';
import Login from './componets/Login.jsx';
import MessagingPage from './chat/MessagingPage';
import ChatScreen from './chat/ChatScreen';
import AdminDashboard from './pages/AdminDashboard.jsx'
import AddFriends from './componets/AddFriends.jsx'
import DemoTag from './componets/DemoTag.jsx'

function App() {
  const [showNotifications, setShowNotifications] = useState(false);
  const [children, setChildren] = useState([]);
  const [isParent, setIsParent] = useState(false);

  useEffect(() => {
    const fetchChildren = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        return;
      }
      try {
        const res = await API.get('/users/children');
        if (res.data && res.data.length > 0) {
          setChildren(res.data);
          setIsParent(true);
        } else {
          setIsParent(false);
        }
      } catch (error) {
        console.error('Error fetching children:', error);
        setIsParent(false);
      }
    };
    fetchChildren();
  }, []);

  return (
    <Router>
      <DemoTag />
      {/* Removed the bell icon and children display from here */}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/messages" element={<MessagingPage />} />
        <Route path="/chat/:userId" element={<ChatScreen />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/add-friends" element={<AddFriends />} />
      </Routes>
    </Router>
  );
}

export default App;
