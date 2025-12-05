const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const authMiddleware = require('../middleware/authMiddleware');
console.log('authController JWT_SECRET:', process.env.JWT_SECRET);

exports.register = async (req, res) => {
  try {
    const { name, email, password, age, parentEmail } = req.body;

    if (typeof age !== 'number') return res.status(400).json({ message: 'Age must be a number' });

    let finalParentId = null;
    if (age < 18) {
      if (!parentEmail) {
        return res.status(400).json({ message: 'Parent email is required for users under 18' });
      }
      const parent = await User.findOne({ email: parentEmail });
      if (!parent) {
        return res.status(404).json({ message: 'Parent with provided email not found' });
      }
      finalParentId = parent._id; // Use the parent's actual _id
    }

    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: 'Email already registered' });

    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hash, age, parentId: finalParentId });

    // If a parentId is provided, add the new user to the parent's children array
    if (finalParentId) {
      await User.findByIdAndUpdate(finalParentId, { $push: { children: user._id } });
    }

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ token, id: user._id, name: user.name, email: user.email, age: user.age });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: 'Invalid credentials' });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(400).json({ message: 'Invalid credentials' });

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user._id, name: user.name, email: user.email, age: user.age } });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

exports.verifyPassword = async (req, res) => {
  try {
    const { password } = req.body;
    const userId = req.user.id; // Assuming user ID is available from auth middleware

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Incorrect password.' });
    }

    res.status(200).json({ message: 'Password verified successfully.' });
  } catch (error) {
    console.error('Error during password verification:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};
