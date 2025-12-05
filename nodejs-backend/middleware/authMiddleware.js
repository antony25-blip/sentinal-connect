const jwt = require('jsonwebtoken');
console.log('authMiddleware JWT_SECRET:', process.env.JWT_SECRET);

module.exports = (req, res, next) => {
    console.log('authMiddleware: Request received.');
    let token = req.header('Authorization');
    console.log('authMiddleware: Authorization header:', token);
    if (!token) {
        console.log('authMiddleware: No token provided.');
        return res.status(401).json({ message: 'No token, authorization denied' });
    }
    // Extract token string from "Bearer <token>"
    if (token.startsWith('Bearer ')) {
        token = token.slice(7, token.length).trim();
    }
    console.log('authMiddleware: Received token (extracted):', token);
    console.log('authMiddleware: JWT_SECRET used for verification:', process.env.JWT_SECRET);
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        console.log('authMiddleware: Decoded token:', decoded);
        req.user = decoded; // { id: user._id }
        console.log('authMiddleware: Token verified, calling next().');
        next();
    } catch (err) {
        console.error('authMiddleware: Token verification failed:', err.message);
        res.status(401).json({ message: 'Token is not valid' });
    }
};
