require('dotenv').config();

// Set default values for environment variables
process.env.JWT_SECRET = process.env.JWT_SECRET || 'default-jwt-secret-for-development-only';
console.log('Server JWT_SECRET:', process.env.JWT_SECRET ? 'Set' : 'Missing');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path'); // Import path module

const authRoutes = require('./routes/auth');
const friendRoutes = require('./routes/friend');
const messageRoutes = require('./routes/message');
const userRoutes = require('./routes/user');
const adminRoutes = require('./routes/admin'); // Import admin routes
const notificationRoutes = require('./routes/notification'); // Import notification routes

const app = express();
const http = require('http');
const server = http.createServer(app);
const { Server } = require("socket.io");

const io = new Server(server, {
  cors: {
    origin: function (origin, callback) {
      // Allow requests with no origin (like mobile apps)
      if (!origin) return callback(null, true);
      
      // Allow localhost and common local network IPs
      const allowedOrigins = [
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://192.168.242.237:5173', // Your previous IP
        'http://155.155.1.54:5173', // Your current IP
        /^http:\/\/192\.168\.\d+\.\d+:5173$/, // Allow any 192.168.x.x IP
        /^http:\/\/10\.\d+\.\d+\.\d+:5173$/,  // Allow any 10.x.x.x IP
        /^http:\/\/172\.(1[6-9]|2\d|3[01])\.\d+\.\d+:5173$/, // Allow 172.16-31.x.x IPs
        /^http:\/\/155\.155\.\d+\.\d+:5173$/ // Allow any 155.155.x.x IP
      ];
      
      const isAllowed = allowedOrigins.some(allowedOrigin => {
        if (typeof allowedOrigin === 'string') {
          return origin === allowedOrigin;
        } else {
          return allowedOrigin.test(origin);
        }
      });
      
      if (isAllowed) {
        callback(null, true);
      } else {
        console.log('CORS blocked origin:', origin);
        callback(new Error('Not allowed by CORS'));
      }
    },
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true
  }
});

const userSocketMap = {}; // userId -> socketId

io.on('connection', (socket) => {
  console.log('a user connected', socket.id);

  socket.on('joinRoom', (userId) => {
    userSocketMap[userId] = socket.id;
    socket.join(userId); // Join a room named after the userId
    console.log(`User ${userId} joined room with socket ID ${socket.id}`);
  });

  socket.on('disconnect', () => {
    console.log('user disconnected', socket.id);
    // Remove the user from the map on disconnect
    for (const userId in userSocketMap) {
      if (userSocketMap[userId] === socket.id) {
        delete userSocketMap[userId];
        console.log(`User ${userId} removed from map`);
        break;
      }
    }
  });
});

app.set('io', io); // Make io available in controllers

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    // Allow localhost and common local network IPs
    const allowedOrigins = [
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://192.168.242.237:5173', // Your previous IP
      'http://155.155.1.54:5173', // Your current IP
      /^http:\/\/192\.168\.\d+\.\d+:5173$/, // Allow any 192.168.x.x IP
      /^http:\/\/10\.\d+\.\d+\.\d+:5173$/,  // Allow any 10.x.x.x IP
      /^http:\/\/172\.(1[6-9]|2\d|3[01])\.\d+\.\d+:5173$/, // Allow 172.16-31.x.x IPs
      /^http:\/\/155\.155\.\d+\.\d+:5173$/ // Allow any 155.155.x.x IP
    ];
    
    const isAllowed = allowedOrigins.some(allowedOrigin => {
      if (typeof allowedOrigin === 'string') {
        return origin === allowedOrigin;
      } else {
        return allowedOrigin.test(origin);
      }
    });
    
    if (isAllowed) {
      callback(null, true);
    } else {
      console.log('CORS blocked origin:', origin);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
}));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '..', 'public', 'uploads'))); // Explicitly serve uploads directory
app.use(express.static(path.join(__dirname, '..', 'public'))); // Serve static files from the project root's 'public' directory

app.use('/api/auth', authRoutes);
app.use('/api/friends', friendRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes); // Add admin routes
app.use('/api/notifications', notificationRoutes); // Add notification routes
// Health check
app.get('/api/health', (_, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/messagingapp';

mongoose.connect(MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected');
    server.listen(PORT, '0.0.0.0', () =>
      console.log(`✅ Server running on port ${PORT}`)
    );
  })
  .catch(err => {
    console.error('❌ Mongo connection error:', err.message);
    process.exit(1);
  });
