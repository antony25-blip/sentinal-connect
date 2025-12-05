const FriendRequest = require('../models/FriendRequest');
const User = require('../models/User');
const Message = require('../models/Message'); // Import the Message model

// Send Friend Request
exports.sendRequest = async (req, res) => {
    console.log('Backend: sendRequest received.');
    try {
        const from = req.user.id;
        const { to } = req.body;
        console.log(`Backend: From user: ${from}, To user: ${to}`);

        if (from === to) {
            console.log('Backend: sendRequest - Error: Cannot send request to self.');
            return res.status(400).json({ message: "You can't send a request to yourself" });
        }

        const existingRequest = await FriendRequest.findOne({ from, to });
        if (existingRequest) {
            console.log('Backend: sendRequest - Error: Request already sent.', existingRequest);
            return res.status(400).json({ message: 'Request already sent' });
        }

        const request = await FriendRequest.create({ from, to });
        console.log('Backend: Friend request created:', request);
        res.json({ message: 'Friend request sent', request });
    } catch (err) {
        console.error('Backend: Error in sendRequest:', err.message);
        res.status(500).json({ error: err.message });
    }
};

// Get Friend Requests (for logged-in user)
exports.getRequests = async (req, res) => {
    try {
        const userId = req.user.id;
        console.log('Backend: getRequests - Fetching requests for userId:', userId);
        const requests = await FriendRequest.find({
            $or: [{ to: userId }, { from: userId }],
            status: 'pending',
        })
            .populate('from', 'name email')
            .populate('to', 'name email');
        console.log('Backend: getRequests - Found requests:', requests);
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.json(requests);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Get Friends List (for logged-in user)
exports.getFriendsList = async (req, res) => {
    try {
        const userId = req.user.id;
        const user = await User.findById(userId).populate('friends', 'name email age profilePicture about friends');
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const friendsWithLastMessage = await Promise.all(user.friends.map(async (friend) => {
            const lastMessage = await Message.findOne({
                $or: [
                    { sender: userId, receiver: friend._id },
                    { sender: friend._id, receiver: userId }
                ]
            })
            .sort({ createdAt: -1 })
            .limit(1);

            return {
                ...friend.toObject(),
                lastMessageAt: lastMessage ? lastMessage.createdAt : null
            };
        }));

        console.log('Backend: getFriendsList - friendsWithLastMessage data before sending:', friendsWithLastMessage);
        res.json(friendsWithLastMessage);
    } catch (err) {
        console.error('Error fetching friends list:', err);
        res.status(500).json({ error: err.message });
    }
};

// Respond to Friend Request (accept or decline)
exports.respondToRequest = async (req, res) => {
    console.log('Backend: respondToRequest received.');
    try {
        const { requestId, action } = req.body;
        const userId = req.user.id; // The user performing the action
        console.log(`Backend: Request ID: ${requestId}, Action: ${action}, User ID: ${userId}`);

        const request = await FriendRequest.findById(requestId);
        console.log('Backend: Result of findById:', request);

        if (!request) {
            console.log('Backend: Request not found.');
            return res.status(404).json({ message: 'Request not found' });
        }

        // Ensure the current user is the recipient of the request
        if (request.to.toString() !== userId) {
            console.log('Backend: User not authorized to respond to this request.');
            return res.status(401).json({ message: 'Not authorized to respond to this request' });
        }

        if (action === 'accept') {
            request.status = 'accepted';
            await request.save();

            // Add each user to the other's friends list
            await User.findByIdAndUpdate(request.from, { $addToSet: { friends: request.to } });
            await User.findByIdAndUpdate(request.to, { $addToSet: { friends: request.from } });
            console.log('Backend: Friend request accepted.');
            res.json({ message: 'Friend request accepted' });
        } else if (action === 'decline') {
            request.status = 'declined';
            await request.save();
            // Optionally, delete the request after declining if it's not needed for history
            // await FriendRequest.findByIdAndDelete(requestId);
            console.log('Backend: Friend request declined.');
            res.json({ message: 'Friend request declined' });
        } else {
            console.log('Backend: Invalid action.');
            res.status(400).json({ message: 'Invalid action' });
        }
    } catch (err) {
        console.error('Backend: Error in respondToRequest:', err.message);
        res.status(500).json({ error: err.message });
    }
};

// Cancel Friend Request
exports.cancelRequest = async (req, res) => {
    console.log('Backend: cancelRequest received.');
    try {
        const { requestId } = req.body;
        const userId = req.user.id; // The user cancelling the request
        console.log(`Backend: Request ID: ${requestId}, User ID: ${userId}`);

        const request = await FriendRequest.findById(requestId);

        if (!request) {
            console.log('Backend: Request not found.');
            return res.status(404).json({ message: 'Request not found' });
        }

        // Ensure the current user is the sender of the request
        if (request.from.toString() !== userId) {
            console.log('Backend: User not authorized to cancel this request.');
            return res.status(401).json({ message: 'Not authorized to cancel this request' });
        }

        // Only pending requests can be cancelled
        if (request.status !== 'pending') {
            console.log('Backend: Only pending requests can be cancelled.');
            return res.status(400).json({ message: 'Only pending requests can be cancelled' });
        }

        await FriendRequest.findByIdAndDelete(requestId);
        console.log('Backend: Friend request cancelled.');
        res.json({ message: 'Friend request cancelled' });
    } catch (err) {
        console.error('Backend: Error in cancelRequest:', err.message);
        res.status(500).json({ error: err.message });
    }
};

// Unfriend a user
exports.unfriendUser = async (req, res) => {
    console.log('Backend: unfriendUser received.');
    try {
        const userId = req.user.id; // The logged-in user
        const friendId = req.params.userId; // The friend to unfriend
        console.log(`Backend: User ${userId} attempting to unfriend ${friendId}`);

        if (userId === friendId) {
            return res.status(400).json({ message: "You cannot unfriend yourself." });
        }

        // Remove friendId from userId's friends list
        await User.findByIdAndUpdate(userId, { $pull: { friends: friendId } });

        // Remove userId from friendId's friends list
        await User.findByIdAndUpdate(friendId, { $pull: { friends: userId } });

        // Optionally, remove any pending friend requests between them
        await FriendRequest.deleteMany({
            $or: [
                { from: userId, to: friendId },
                { from: friendId, to: userId },
            ],
            status: 'pending', // Only delete pending requests
        });

        console.log(`Backend: User ${userId} successfully unfriended ${friendId}.`);
        res.json({ message: 'User unfriended successfully' });
    } catch (err) {
        console.error('Backend: Error in unfriendUser:', err.message);
        res.status(500).json({ error: err.message });
    }
};
