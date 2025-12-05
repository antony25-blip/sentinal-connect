const Message = require('../models/Message');
const User = require('../models/User');
const mongoose = require('mongoose'); // Import mongoose
const { encrypt, decrypt } = require('../utils/encryptionUtils');
const Notification = require('../models/Notification'); // Import Notification model

// optional lightweight check placeholder (replace later with your ML)
// function looksSuspicious(text) {
//   try {
//     const hasAt = /@/.test(text);
//     const manyDots = (text.match(/\./g) || []).length > 4;
//     const hasIP = /\b\d{1,3}(\.\d{1,3}){3}\b/.test(text);
//     return hasAt || manyDots || hasIP;
//   } catch { return false; }
// }
// controllers/messageController.js
exports.sendMessage = async (req, res) => {
    try {
      const senderId = req.user.id;
      const { receiver, content } = req.body;
      if (!receiver || !content) return res.status(400).json({ message: 'receiver & content required' });
  
      const sender = await User.findById(senderId);
      const receiverUser = await User.findById(receiver);

      if (!sender || !receiverUser) {
          return res.status(404).json({ message: 'Sender or receiver not found' });
      }

      if (!sender.friends.map(String).includes(String(receiver))) {
        return res.status(403).json({ message: 'Can only message friends' });
      }
      
      const encryptedContent = encrypt(content); 
      console.log('Encrypted content:', encryptedContent);
      const message = await Message.create({ sender: senderId, receiver, encryptedContent, read: false });
  
      res.status(201).json({ ...message.toObject(), content: decrypt(message.encryptedContent) });

      const io = req.app.get('io');
      io.to(senderId.toString()).emit('newMessage', {
        ...message.toObject(),
        content: decrypt(message.encryptedContent),
        sender_email: sender.email,
      });
      io.to(receiver.toString()).emit('newMessage', {
        ...message.toObject(),
        content: decrypt(message.encryptedContent),
        sender_email: sender.email,
      });

    } catch (e) {
      console.error('Error sending message:', e.message);
      res.status(500).json({ error: e.message });
    }
  };
  
  exports.getMessages = async (req, res) => {  // renamed from thread
    try {
      const me = req.user.id;
      const other = new mongoose.Types.ObjectId(req.params.userId); // Convert to ObjectId
      console.log('Fetching messages for otherUserId:', other);

      const msgs = await Message.find({
        $or: [
          { sender: me, receiver: other },
          { sender: other, receiver: me }
        ]
      }).sort({ createdAt: 1 })
      .populate('sender', 'email') // Populate sender to get email
      .populate('receiver', 'email'); // Populate receiver to get email

      const formattedMsgs = msgs.map(msg => {
        const decryptedContent = decrypt(msg.encryptedContent);

        return {
          ...msg.toObject(),
          content: decryptedContent, // Decrypt the content for display
          sender_id: msg.sender._id,
          receiver_id: msg.receiver._id,
          sender_email: msg.sender.email,
          receiver_email: msg.receiver.email,
        };
      });
  
      res.json(formattedMsgs);
    } catch (e) {
      console.error('Error getting messages (details):', e);
      console.error('Error getting messages (message):', e.message); // Add more detailed logging
      res.status(500).json({ error: e.message });
    }
  };

  exports.markAsRead = async (req, res) => {
    try {
      const myId = req.user.id;
      const { otherUserId } = req.body;

      if (!otherUserId) {
        return res.status(400).json({ message: 'otherUserId is required' });
      }

      // Mark messages from other user to me as read
      await Message.updateMany(
        { sender: otherUserId, receiver: myId, read: false },
        { $set: { read: true } }
      );

      res.status(200).json({ message: 'Messages marked as read' });
    } catch (e) {
      console.error('Error marking messages as read:', e.message);
      res.status(500).json({ error: e.message });
    }
  };

  exports.getUnreadCounts = async (req, res) => {
    try {
      const myId = new mongoose.Types.ObjectId(req.user.id); // Convert to ObjectId
      console.log('Fetching unread counts for userId:', myId); // Log converted ID

      const unreadCounts = await Message.aggregate([
        { $match: { receiver: myId, read: false } },
        { $group: { _id: '$sender', count: { $sum: 1 } } }
      ]);

      const formattedCounts = unreadCounts.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {});

      res.status(200).json(formattedCounts);
    } catch (e) {
      console.error('Error fetching unread counts:', e.message);
      res.status(500).json({ error: e.message });
    }
  };
  

