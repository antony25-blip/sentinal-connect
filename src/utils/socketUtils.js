import { io } from 'socket.io-client';

// Utility function to get the correct backend URL for Socket.io
export const getSocketUrl = () => {
  // If we're on localhost, use localhost
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    return 'http://localhost:5000';
  }
  // Otherwise, use the same hostname as the frontend but with port 5000
  return `http://${window.location.hostname}:5000`;
};

// Create a Socket.io connection with the correct URL
export const createSocketConnection = () => {
  const socketUrl = getSocketUrl();
  console.log('Socket connecting to:', socketUrl);
  return io(socketUrl, { transports: ['websocket'] });
};
