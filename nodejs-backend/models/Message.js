const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  sender:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  receiver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  content:  { type: String }, // Make content optional
  encryptedContent: { type: String, required: true }, // New field for encrypted content
  read: { type: Boolean, default: false }, // New field for read status
}, { timestamps: true });

schema.index({ sender: 1, receiver: 1, createdAt: 1 });
module.exports = mongoose.model('Message', schema);
