const jwt = require('jsonwebtoken');
const User = require('../models/User');

const adminMiddleware = async (req, res, next) => {
  console.log('adminMiddleware: Request received.');
  console.log('adminMiddleware: All headers:', req.headers); // New log for all headers
  // Get token from header (changed from 'x-auth-token' to 'Authorization')
  let token = req.header('Authorization');
  console.log('adminMiddleware: Authorization header:', token);

  // Check if no token
  if (!token) {
    console.log('adminMiddleware: No token provided.');
    return res.status(401).json({ msg: 'No token, authorization denied' });
  }

  // Extract token string from "Bearer <token>" (if present)
  if (token.startsWith('Bearer ')) {
    token = token.slice(7, token.length).trim();
  }
  console.log('adminMiddleware: Received token (extracted):', token);

  // Verify token
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('adminMiddleware: Decoded token:', decoded);
    req.user = decoded; // Corrected: decoded itself contains the user ID
    console.log('adminMiddleware: req.user.id:', req.user.id);

    // Check if user is an admin
    const user = await User.findById(req.user.id);
    console.log('adminMiddleware: User found from DB:', user ? user.email : 'None', 'Role:', user ? user.role : 'None');
    if (!user || user.role !== 'admin') {
      console.log('adminMiddleware: Access denied. User is not admin or not found.');
      return res.status(403).json({ msg: 'Access denied: Not an administrator' });
    }

    console.log('adminMiddleware: Access granted. Calling next().');
    next();
  } catch (err) {
    console.error('adminMiddleware: Token verification failed:', err.message);
    res.status(401).json({ msg: 'Token is not valid' });
  }
};

module.exports = adminMiddleware;
