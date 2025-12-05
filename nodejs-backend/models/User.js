const mongoose = require('mongoose');
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, index: { unique: true } },
  password: { type: String, required: true },
  age: { type: Number, required: true },
  parentId: { type: String}, // required only if age < 18
  profilePicture: { type: String, default: '' }, // Add profile picture field
  about: { type: String, default: '' }, // Add about section field
  friends: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  children: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], // Add children field
  role: { type: String, enum: ['user', 'admin'], default: 'user' }, // Add role field
}, { timestamps: true });
module.exports = mongoose.model('User', userSchema);
